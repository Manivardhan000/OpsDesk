import test from 'node:test';
import assert from 'node:assert/strict';
import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import Incident from '../src/models/Incident.js';
const uri=process.env.TEST_MONGODB_URI;
test('MongoDB-backed API lifecycle and error handling',async t=>{
  assert.ok(uri,'Set TEST_MONGODB_URI to a dedicated database ending in _test.');
  const dbName=new URL(uri).pathname.slice(1);
  assert.match(dbName,/^[A-Za-z0-9_-]+_test$/,'Refusing to use a non-test database.');
  // Isolate this run in its own collection-bearing database; cleanup touches only that DB.
  await mongoose.connect(uri,{dbName:`${dbName}_${process.pid}_${Date.now()}`,serverSelectionTimeoutMS:5000});
  let server;
  t.after(async()=>{try{if(server?.listening) await new Promise(resolve=>server.close(resolve));await mongoose.connection.dropDatabase()}finally{await mongoose.disconnect()}});
  server=createApp().listen(0,'127.0.0.1');
  await new Promise((resolve,reject)=>{server.once('listening',resolve);server.once('error',reject)});
  const root=`http://127.0.0.1:${server.address().port}/api`;
  async function req(path,method='GET',body){const res=await fetch(root+path,{method,...(body!==undefined?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});return {status:res.status,data:res.status===204?null:await res.json()}}
  async function malformedReq(path,method){const res=await fetch(root+path,{method,headers:{'Content-Type':'application/json'},body:'{'});return {status:res.status,data:await res.json()}}
  assert.equal((await req('/health')).status,200);
  assert.equal((await req('/incidents','POST',{})).status,400);
  const input={title:'Payment failures',service:'Payments',description:'Payment requests are returning errors.',severity:'Critical',assignee:'Tester'};
  const created=await req('/incidents','POST',input);
  assert.equal(created.status,201);const id=created.data._id;const version0=created.data.__v;
  assert.equal(created.data.status,'Open');assert.ok(await Incident.findById(id));
  assert.equal((await req(`/incidents/${id}`)).data.title,input.title);
  assert.equal((await req('/incidents?q=payment&severity=Critical')).data.total,1);
  assert.equal((await req('/incidents?q=unmatched')).data.total,0);
  assert.equal((await req('/incidents?status=bad')).status,400);
  assert.equal((await req('/incidents?page=0')).status,400);
  assert.equal((await req('/incidents/stats')).data.critical,1);
  assert.equal((await req(`/incidents/${id}`,'PATCH',{status:'Investigating',__v:version0})).status,200);
  assert.equal((await req(`/incidents/${id}`,'PATCH',{title:'Missing version test'})).status,400);
  const investigating=await req(`/incidents/${id}`);
  assert.equal(investigating.data.__v,version0+1);
  const staleUpdate=await req(`/incidents/${id}`,'PATCH',{title:'Overwritten title',__v:version0});
  assert.equal(staleUpdate.status,409);
  assert.match(staleUpdate.data.message,/reopen it/i);
  assert.equal((await req(`/incidents/${id}`)).data.title,input.title);
  const resolved=await req(`/incidents/${id}`,'PATCH',{status:'Resolved',__v:investigating.data.__v});
  assert.equal(resolved.status,200);assert.ok(resolved.data.resolvedAt);
  assert.equal((await req('/incidents/stats')).data.resolved,1);
  assert.equal((await req('/incidents/stats')).data.critical,0);
  assert.equal((await req(`/incidents/${id}`,'PATCH',{status:'Investigating',__v:resolved.data.__v})).status,409);
  const reopened=await req(`/incidents/${id}`,'PATCH',{status:'Open',__v:resolved.data.__v});
  assert.equal(reopened.data.resolvedAt,null);
  assert.equal((await req('/incidents/invalid')).status,400);
  assert.equal((await req(`/incidents/${id}`,'PATCH',{severity:'bad',__v:reopened.data.__v})).status,400);

  await t.test('rejects invalid versions on PATCH and DELETE',async()=>{
    for (const version of ['1',-1,1.5,null]) {
      assert.equal((await req(`/incidents/${id}`,'PATCH',{title:'Invalid version',__v:version})).status,400);
      assert.equal((await req(`/incidents/${id}`,'DELETE',{__v:version})).status,400);
    }
    assert.equal((await req(`/incidents/${id}`)).data.title,input.title);
  });
  await t.test('rejects MongoDB operator fields without changing the incident',async()=>{
    const response=await req(`/incidents/${id}`,'PATCH',{$set:{title:'Operator overwrite'},__v:reopened.data.__v});
    assert.equal(response.status,400);
    assert.equal((await req(`/incidents/${id}`)).data.title,input.title);
  });
  await t.test('rejects invalid incident IDs on mutation routes',async()=>{
    assert.equal((await req('/incidents/not-an-id','PATCH',{title:'Invalid ID',__v:0})).status,400);
    assert.equal((await req('/incidents/not-an-id','DELETE',{__v:0})).status,400);
  });
  await t.test('rejects malformed JSON on mutation routes',async()=>{
    assert.equal((await malformedReq(`/incidents/${id}`,'PATCH')).status,400);
    assert.equal((await malformedReq(`/incidents/${id}`,'DELETE')).status,400);
  });
  await t.test('paginates more than 20 matching incidents without overlap',async()=>{
    const records=Array.from({length:21},(_,index)=>({
      title:`Pagination probe incident ${index}`,
      service:'Pagination probe',
      description:'Created for the isolated pagination regression test.',
      severity:'Low',
      status:'Open',
      assignee:'Test runner'
    }));
    await Incident.insertMany(records);
    const pageOne=await req('/incidents?q=pagination+probe&page=1');
    const pageTwo=await req('/incidents?q=pagination+probe&page=2');
    assert.equal(pageOne.status,200);
    assert.equal(pageOne.data.total,21);
    assert.equal(pageOne.data.limit,20);
    assert.equal(pageOne.data.items.length,20);
    assert.equal(pageTwo.status,200);
    assert.equal(pageTwo.data.page,2);
    assert.equal(pageTwo.data.items.length,1);
    assert.equal(new Set([...pageOne.data.items,...pageTwo.data.items].map(item=>item._id)).size,21);
  });
  await t.test('applies severity, status, and search filters together',async()=>{
    await Incident.insertMany([
      {title:'Filter probe exact match',service:'Filter probe',description:'Combined filter match fixture.',severity:'Critical',status:'Investigating'},
      {title:'Filter probe wrong severity',service:'Filter probe',description:'Combined filter exclusion fixture.',severity:'High',status:'Investigating'},
      {title:'Filter probe wrong status',service:'Filter probe',description:'Combined filter exclusion fixture.',severity:'Critical',status:'Open'}
    ]);
    const result=await req('/incidents?q=filter+probe&severity=Critical&status=Investigating');
    assert.equal(result.status,200);
    assert.equal(result.data.total,1);
    assert.equal(result.data.items[0].title,'Filter probe exact match');
  });
  assert.equal((await req(`/incidents/${id}`,'DELETE')).status,400);
  const staleDelete=await req(`/incidents/${id}`,'DELETE',{__v:resolved.data.__v});
  assert.equal(staleDelete.status,409);
  assert.ok(await Incident.findById(id));
  assert.equal((await req(`/incidents/${id}`,'DELETE',{__v:reopened.data.__v})).status,204);
  assert.equal(await Incident.findById(id),null);
  assert.equal((await req(`/incidents/${id}`)).status,404);
  assert.equal((await req('/unknown')).status,404);
  assert.equal((await malformedReq('/incidents','POST')).status,400);
});
