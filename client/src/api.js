export async function request(path,options={}) {
  const response = await fetch(`/api${path}`,{...options,headers:{...(options.body?{'Content-Type':'application/json'}:{}),...options.headers}});
  if (response.status === 204) return null;
  let data;
  try { data = await response.json(); } catch { throw new Error('Invalid server response. Is the API running?'); }
  if (!response.ok) throw new Error(data.message || `Request failed (${response.status})`);
  return data;
}
export const api = {
  list: (filters, signal) => request(`/incidents?${new URLSearchParams(filters)}`,{signal}),
  stats: signal => request('/incidents/stats',{signal}),
  create: data => request('/incidents',{method:'POST',body:JSON.stringify(data)}),
  update: (id,data,version) => request(`/incidents/${id}`,{method:'PATCH',body:JSON.stringify({...data,__v:version})}),
  remove: (id,version) => request(`/incidents/${id}`,{method:'DELETE',body:JSON.stringify({__v:version})})
};
