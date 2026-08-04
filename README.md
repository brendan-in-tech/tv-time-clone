# TV Time Clone

A full-featured web recreation of the discontinued [TV Time](https://en.wikipedia.org/wiki/TV_Time) app — track shows & movies, mark episodes watched, discover content, and engage with the community (spoiler-free).

## Quick Start

```bash
npm install
npm run dev
```

Open **http://localhost:5173**

### Database (Neon)

```bash
# 1. Create a free project at https://neon.tech
# 2. Copy the connection string into .env
cp .env.example .env
# DATABASE_URL=postgresql://...

npm run db:migrate   # create tables + seed demo user
```

The server auto-migrates on startup. Demo data (Breaking Bad, etc.) is seeded once.

### Optional: Live TheTVDB Data

```bash
cp .env.example .env
# Add your key from https://www.thetvdb.com/dashboard/account/apikey
```

If your key requires a subscriber PIN, also set `TVDB_PIN`. TMDB is used only as a fallback when no TVDB key is set.

## Features

- **Shows** — Watch list, episode tracking, yellow progress bars, upcoming episodes
- **Movies** — Watch list, mark watched, upcoming releases
- **Discover** — Search, trending, genre filters, personalized recommendations
- **Profile** — TV Time clock, stats, badges, custom lists, notifications
- **Social** — Episode/movie ratings, emotions, comments, character votes (spoiler-gated)
- **Where to watch** — Streaming provider info via TMDB

## Stack

- **Frontend:** Vite, Vanilla JS, Tailwind CSS
- **Backend:** Node.js, Express, [Neon](https://neon.tech) Postgres
- **Data:** [TheTVDB](https://www.thetvdb.com/) API v4 (same source as original TV Time), TMDB fallback

## Comparison

See [COMPARISON.md](./COMPARISON.md) for a detailed 1:1 feature comparison against the original TV Time app.

## iPhone App (Capacitor)

The same UI runs as a native iOS app. The Express API still runs on your Mac — the app is the frontend shell.

### Simulator (easiest)

```bash
npm install
npm run dev:server          # keep running in one terminal
npm run build:ios           # build web assets + sync to ios/
npm run cap:open:ios        # opens Xcode
```

In Xcode, pick an **iPhone simulator** and press Run. The app calls `http://127.0.0.1:3001/api`.

### Physical iPhone (same Wi‑Fi)

1. Start the API: `npm run dev:server`
2. Get your Mac’s IP: `ipconfig getifaddr en0`
3. Build with your LAN URL:
   ```bash
   VITE_API_URL=http://YOUR_MAC_IP:3001/api npm run build:ios
   npm run cap:open:ios
   ```
4. In Xcode, select your device, enable your Apple Developer team under **Signing & Capabilities**, then Run.

### Scripts

| Command | Description |
|---------|-------------|
| `npm run build:ios` | Build frontend + sync to `ios/` |
| `npm run cap:sync` | Copy latest web build into iOS project |
| `npm run cap:open:ios` | Open the project in Xcode |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start API + frontend dev servers |
| `npm run build` | Build frontend for production |
| `npm run db:migrate` | Create Neon tables + seed demo data |
| `npm start` | Run production server |
