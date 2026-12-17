import 'dotenv/config';
import mongoose from 'mongoose';
import Incident from './models/Incident.js';
const samples = [
 ['API gateway latency spike','API Gateway','Critical','Investigating','A. Rao','P95 latency increased during the evening traffic peak. Investigate upstream dependencies.'],
 ['Checkout service timeout','Payments','High','Open','M. Patel','Checkout requests are timing out for some users. Review recent deployment and network logs.'],
 ['Database connection saturation','Database','High','Investigating','S. Kumar','Connection pool utilization remains above normal levels during traffic bursts.'],
 ['Background jobs delayed','Job Queue','Medium','Open','','Scheduled report processing is delayed. Check worker capacity and queue depth.'],
 ['Certificate renewal completed','Edge Network','Low','Resolved','A. Rao','Certificate renewal was completed and the endpoint was verified.'],
 ['Cache miss rate elevated','Redis Cache','Medium','Resolved','M. Patel','Cache configuration restored and the miss rate returned to normal.']
];
try {
 if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in server/.env');
 await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:5000});
 if (await Incident.countDocuments()) console.log('Seed skipped: database already contains incidents.');
 else { await Incident.insertMany(samples.map(([title,service,severity,status,assignee,description])=>({title,service,severity,status,assignee,description,resolvedAt:status==='Resolved'?new Date():null}))); console.log('Created six sample incidents.'); }
} catch(err) {console.error(err.message);process.exitCode=1;} finally {await mongoose.disconnect();}
