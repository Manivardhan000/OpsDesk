import mongoose from 'mongoose';
import { severities, statuses } from '../domain/incident.js';
const incidentSchema = new mongoose.Schema({
  title: { type: String, required:true, trim:true, minlength:3, maxlength:100 },
  service: { type:String, required:true, trim:true, minlength:2, maxlength:60 },
  description: { type:String, required:true, trim:true, minlength:10, maxlength:1000 },
  assignee: { type:String, trim:true, maxlength:60, default:'' },
  severity: { type:String, required:true, enum:severities },
  status: { type:String, enum:statuses, default:'Open' },
  resolvedAt: { type:Date, default:null }
}, { timestamps:true, optimisticConcurrency:true });
incidentSchema.index({ status:1, createdAt:-1 });
incidentSchema.index({ severity:1, createdAt:-1 });
export default mongoose.model('Incident',incidentSchema);
