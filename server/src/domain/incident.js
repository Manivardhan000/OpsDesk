export const severities = ['Critical', 'High', 'Medium', 'Low'];
export const statuses = ['Open', 'Investigating', 'Resolved'];
const transitions = { Open: ['Investigating','Resolved'], Investigating: ['Open','Resolved'], Resolved: ['Open'] };
export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function validateIncident(input, partial = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new HttpError(400, 'A JSON object is required.');
  const rules = { title: [3,100], service: [2,60], description: [10,1000], assignee: [0,60] };
  const allowed = [...Object.keys(rules), 'severity', 'status'];
  if (Object.keys(input).some(key => !allowed.includes(key))) throw new HttpError(400, 'Unknown incident field.');
  const result = {};
  for (const [key,[min,max]] of Object.entries(rules)) {
    if (!(key in input)) {
      if (!partial && key !== 'assignee') throw new HttpError(400, `${key} is required.`);
      continue;
    }
    if (typeof input[key] !== 'string') throw new HttpError(400, `${key} must be text.`);
    const value = input[key].trim();
    if (value.length < min || value.length > max) throw new HttpError(400, `${key} must contain ${min}–${max} characters.`);
    result[key] = value;
  }
  for (const [key, values] of [['severity',severities],['status',statuses]]) {
    if (!(key in input)) {
      if (!partial && key === 'severity') throw new HttpError(400, 'severity is required.');
      continue;
    }
    if (!values.includes(input[key])) throw new HttpError(400, `Invalid ${key}.`);
    result[key] = input[key];
  }
  if (!partial && result.status && result.status !== 'Open') throw new HttpError(400,'New incidents must be Open.');
  if (!partial) result.status = 'Open';
  if (partial && !Object.keys(result).length) throw new HttpError(400, 'Provide at least one field to update.');
  return result;
}
export function assertTransition(from, to) {
  if (from !== to && !transitions[from]?.includes(to)) throw new HttpError(409, `Cannot move from ${from} to ${to}. Reopen a resolved incident first.`);
}
export function incidentFilters(query) {
  const filter = {};
  for (const [key, options] of [['severity',severities],['status',statuses]]) {
    if (query[key] !== undefined && query[key] !== '') {
      if (!options.includes(query[key])) throw new HttpError(400, `Invalid ${key} filter.`);
      filter[key] = query[key];
    }
  }
  if (query.q !== undefined) {
    if (typeof query.q !== 'string' || query.q.length > 100) throw new HttpError(400, 'Search must be at most 100 characters.');
    const term = query.q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (term) filter.$or = ['title','service','assignee'].map(key => ({ [key]: { $regex: term, $options:'i' } }));
  }
  return filter;
}
