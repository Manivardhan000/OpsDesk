import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import incidents from './routes/incidents.js';
import { errorHandler } from './middleware/errors.js';
export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(express.json({limit:'16kb'}));
  app.get('/api/health',(_req,res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected?200:503).json({status:connected?'ok':'unavailable',database:connected?'connected':'disconnected'});
  });
  app.use('/api/incidents',incidents);
  app.use('/api',(_req,res) => res.status(404).json({message:'API route not found.'}));
  const dist = fileURLToPath(new URL('../../client/dist/',import.meta.url));
  if (existsSync(path.join(dist,'index.html'))) {
    app.use(express.static(dist));
    app.get('/',(_req,res) => res.sendFile(path.join(dist,'index.html')));
  }
  app.use((_req,res) => res.status(404).json({message:'Route not found.'}));
  app.use(errorHandler);
  return app;
}
