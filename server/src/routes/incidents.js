import { Router } from 'express';
import mongoose from 'mongoose';
import Incident from '../models/Incident.js';
import { HttpError, validateIncident, assertTransition, incidentFilters } from '../domain/incident.js';
const router = Router();
router.get('/stats', async (_req,res) => {
  const [total,open,investigating,resolved,critical] = await Promise.all([
    Incident.countDocuments(), Incident.countDocuments({status:'Open'}),
    Incident.countDocuments({status:'Investigating'}), Incident.countDocuments({status:'Resolved'}),
    Incident.countDocuments({severity:'Critical',status:{$ne:'Resolved'}})
  ]);
  res.json({total,open,investigating,resolved,critical});
});
router.get('/', async (req,res) => {
  const filter = incidentFilters(req.query);
  const raw = req.query.page ?? '1';
  if (typeof raw !== 'string' || !/^\d+$/.test(raw) || Number(raw)<1 || Number(raw)>10000) throw new HttpError(400,'Invalid page.');
  const page = Number(raw), limit = 20;
  const [items,total] = await Promise.all([Incident.find(filter).sort({createdAt:-1,_id:-1}).skip((page-1)*limit).limit(limit).lean(),Incident.countDocuments(filter)]);
  res.json({items,total,page,limit});
});
router.post('/', async (req,res) => {
  const item = await Incident.create(validateIncident(req.body));
  res.status(201).json(item);
});
router.param('id', async (req,_res,next,id) => {
  if (!mongoose.isObjectIdOrHexString(id)) return next(new HttpError(400,'Invalid incident ID.'));
  try {
    const incident = await Incident.findById(id);
    if (!incident) return next(new HttpError(404,'Incident not found.'));
    req.incident = incident; next();
  } catch (err) { next(err); }
});
router.get('/:id',(req,res) => res.json(req.incident));
router.patch('/:id', async (req,res) => {
  if (!Number.isInteger(req.body?.__v) || req.body.__v < 0) throw new HttpError(400,'A valid incident version (__v) is required.');
  const { __v: version, ...fields } = req.body;
  const changes = validateIncident(fields,true);
  const item = req.incident;
  if (item.__v !== version) throw new HttpError(409,'This incident has changed since you opened it. Reopen it to load the latest version before saving.');
  if (changes.status && changes.status !== item.status) {
    assertTransition(item.status,changes.status);
    item.resolvedAt = changes.status === 'Resolved' ? new Date() : null;
  }
  item.set(changes);
  await item.save();
  res.json(item);
});
router.delete('/:id', async (req,res) => {
  if (!Number.isInteger(req.body?.__v) || req.body.__v < 0) throw new HttpError(400,'A valid incident version (__v) is required.');
  const result = await Incident.deleteOne({_id:req.incident._id,__v:req.body.__v});
  if (!result.deletedCount) throw new HttpError(409,'This incident has changed since you opened it. Reopen it to load the latest version before deleting.');
  res.status(204).end();
});
export default router;
