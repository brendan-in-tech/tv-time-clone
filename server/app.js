import express from 'express';
import cors from 'cors';
import apiRoutes from './routes/api.js';
import { initDb } from './db.js';

const app = express();

app.use(cors());
app.use(express.json());
app.use('/api', apiRoutes);

let readyPromise = null;

export function ensureReady() {
  if (!readyPromise) readyPromise = initDb();
  return readyPromise;
}

export default app;
