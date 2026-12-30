import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { getProviderName } from './media.js';
import { neon } from '@neondatabase/serverless';

const __dirname = dirname(fileURLToPath(import.meta.url));

let sql = null;

function getSql() {
  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!connectionString) {
    throw new Error(
      'DATABASE_URL is required. Connect Neon in Vercel integrations or add the connection string to env vars.'
    );
  }
  if (!sql) sql = neon(connectionString);
  return sql;
}

function toPg(query) {
  let i = 0;
  return query.replace(/\?/g, () => `$${++i}`);
}

export async function get(query, ...params) {
  const rows = await getSql().query(toPg(query), params);
  return rows[0];
}

export async function all(query, ...params) {
  return getSql().query(toPg(query), params);
}

export async function run(query, ...params) {
  const rows = await getSql().query(toPg(query), params);
  return {
    changes: rows.length,
    lastInsertRowid: rows[0]?.id ?? null,
  };
}

async function seedDemoUser() {
  const existing = await get('SELECT id FROM users WHERE username = ?', 'demo');
  if (existing) return existing.id;

  const result = await run(
    'INSERT INTO users (username, display_name, avatar_color) VALUES (?, ?, ?) RETURNING id',
    'demo', 'Demo User', '#ffd633'
  );
  const userId = result.lastInsertRowid;

  // TheTVDB and TMDB number titles differently; the built-in demo catalog uses TMDB ids.
  const tvdbMode = getProviderName() === 'tvdb';
  const id = (tvdbId, tmdbId) => (tvdbMode ? tvdbId : tmdbId);
  const bb = id(81189, 1396);
  const got = id(121361, 1399);
  const st = id(305288, 66732);
  const arcane = id(371028, 94605);
  const tmdbPoster = path => `https://image.tmdb.org/t/p/w342${path}`;

  const demoShows = [
    { tmdb_id: bb, title: 'Breaking Bad', poster_path: 'https://artworks.thetvdb.com/banners/posters/81189-10.jpg', total_episodes: 62 },
    { tmdb_id: got, title: 'Game of Thrones', poster_path: 'https://artworks.thetvdb.com/banners/posters/121361-4.jpg', total_episodes: 73 },
    { tmdb_id: st, title: 'Stranger Things', poster_path: 'https://artworks.thetvdb.com/banners/posters/305288-4.jpg', total_episodes: 42 },
    { tmdb_id: arcane, title: 'Arcane', poster_path: tmdbPoster('/87C0wecB8bHb1PsrKBI4kJiEkgV.jpg'), total_episodes: 18 },
  ];

  for (const show of demoShows) {
    await run(
      'INSERT INTO tracked_shows (user_id, tmdb_id, title, poster_path, total_episodes, status) VALUES (?, ?, ?, ?, ?, ?)',
      userId, show.tmdb_id, show.title, show.poster_path, show.total_episodes, 'watching'
    );
  }

  const watched = [
    [bb, 1, 1, 58], [bb, 1, 2, 48], [bb, 1, 3, 48],
    [got, 1, 1, 62], [got, 1, 2, 56],
    [st, 1, 1, 49], [st, 1, 2, 55], [st, 1, 3, 51],
    [arcane, 1, 1, 41], [arcane, 1, 2, 41],
  ];

  for (const [showId, season, ep, runtime] of watched) {
    await run(
      'INSERT INTO watched_episodes (user_id, show_tmdb_id, season_number, episode_number, runtime) VALUES (?, ?, ?, ?, ?)',
      userId, showId, season, ep, runtime
    );
  }

  const demoMovies = [
    { tmdb_id: id(247, 550), title: 'Fight Club', poster_path: tmdbPoster('/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg'), runtime: 139, watched: 1 },
    { tmdb_id: id(113, 27205), title: 'Inception', poster_path: null, runtime: 148, watched: 1 },
    { tmdb_id: id(287533, 872585), title: 'Oppenheimer', poster_path: null, runtime: 180, watched: 0, release_date: '2023-07-21' },
  ];

  for (const movie of demoMovies) {
    await run(
      'INSERT INTO tracked_movies (user_id, tmdb_id, title, poster_path, runtime, watched, status, release_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      userId, movie.tmdb_id, movie.title, movie.poster_path, movie.runtime,
      movie.watched, movie.watched ? 'watched' : 'watchlist', movie.release_date || null
    );
  }

  const badges = ['first_show', 'first_movie', 'first_rating', 'binge_watcher', 'community_member'];
  for (const badge of badges) {
    await run(
      'INSERT INTO badges (user_id, badge_key) VALUES (?, ?) ON CONFLICT (user_id, badge_key) DO NOTHING',
      userId, badge
    );
  }

  await run(
    'INSERT INTO custom_lists (user_id, name, description) VALUES (?, ?, ?)',
    userId, 'Best Sci-Fi', 'My favorite sci-fi shows and movies'
  );

  const list = await get('SELECT id FROM custom_lists WHERE user_id = ?', userId);
  await run(
    'INSERT INTO list_items (list_id, media_type, tmdb_id, title, poster_path) VALUES (?, ?, ?, ?, ?)',
    list.id, 'show', 305288, 'Stranger Things', 'https://artworks.thetvdb.com/banners/posters/305288-4.jpg'
  );

  await run(
    'INSERT INTO comments (user_id, media_type, media_id, body) VALUES (?, ?, ?, ?)',
    userId, 'episode', `${bb}-1-1`, 'What an opening. That RV scene is iconic.'
  );

  return userId;
}

export async function initDb() {
  const exists = await get(`
    SELECT EXISTS (
      SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'users'
    ) AS ok
  `);

  if (!exists?.ok) {
    const schema = readFileSync(join(__dirname, 'schema.sql'), 'utf8');
    const statements = schema.split(';').map(s => s.trim()).filter(Boolean);
    for (const statement of statements) {
      await getSql().query(statement);
    }
  }

  await seedDemoUser();
  console.log('Neon database ready');
}

export default { get, all, run, initDb };
