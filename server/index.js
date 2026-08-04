import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import apiRoutes from './routes/api.js';
import { initDb } from './db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use('/api', apiRoutes);

const distPath = join(__dirname, '../dist/client');
app.use(express.static(distPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(join(distPath, 'index.html'), err => {
    if (err) next();
  });
});

await initDb();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`TV Time Clone API running on http://localhost:${PORT}`);
  console.log(`  LAN: use your Mac IP with port ${PORT} for iPhone on same Wi‑Fi`);
});
