import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
const port = Number(process.env.PORT || 4000);
try {
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI in server/.env');
  await mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:5000});
  const server = createApp().listen(port,()=>console.log(`OpsDesk API listening on http://localhost:${port}`));
  server.on('error',async err => { console.error('HTTP server failed:',err.message); await mongoose.disconnect(); process.exit(1); });
  for (const signal of ['SIGTERM','SIGINT']) process.once(signal,()=>server.close(async()=>{await mongoose.disconnect(); process.exit(0);}));
} catch (err) { console.error('Startup failed:',err.message); process.exit(1); }
