import 'dotenv/config';
import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import app, { ensureReady } from './app.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;

await ensureReady();

const publicPath = join(__dirname, '../public');
app.use(express.static(publicPath));
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(join(publicPath, 'index.html'), err => {
    if (err) next();
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`TV Time Clone API running on http://localhost:${PORT}`);
  console.log(`  LAN: use your Mac IP with port ${PORT} for iPhone on same Wi‑Fi`);
});
