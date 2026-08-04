import express from 'express';
import cors from 'cors';
import apiRoutes from './routes/api.js';
import { initDb } from './db.js';

const app = express();

let readyPromise = null;

export function ensureReady() {
  if (!readyPromise) readyPromise = initDb();
  return readyPromise;
}

app.use(cors());
app.use(express.json());

app.use(async (req, res, next) => {
  try {
    await ensureReady();
    next();
  } catch (err) {
    next(err);
  }
});

app.use('/api', apiRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    error: err.message || 'Server error',
    hint: !process.env.DATABASE_URL ? 'Set DATABASE_URL in Vercel environment variables' : undefined,
  });
});

export default app;
