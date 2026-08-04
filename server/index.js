import 'dotenv/config';
import app, { ensureReady } from './app.js';

const PORT = process.env.PORT || 3001;

await ensureReady();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`TV Time Clone API running on http://localhost:${PORT}`);
  console.log(`  LAN: use your Mac IP with port ${PORT} for iPhone on same Wi‑Fi`);
});
