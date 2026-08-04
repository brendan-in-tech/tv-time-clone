import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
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

  const demoShows = [
    { tmdb_id: 81189, title: 'Breaking Bad', poster_path: 'https://artworks.thetvdb.com/banners/posters/81189-10.jpg', total_episodes: 62 },
    { tmdb_id: 121361, title: 'Game of Thrones', poster_path: 'https://artworks.thetvdb.com/banners/posters/121361-4.jpg', total_episodes: 73 },
    { tmdb_id: 305288, title: 'Stranger Things', poster_path: 'https://artworks.thetvdb.com/banners/posters/305288-4.jpg', total_episodes: 42 },
    { tmdb_id: 371028, title: 'Arcane', poster_path: 'https://artworks.thetvdb.com/banners/v4/series/371028/posters', total_episodes: 18 },
  ];

  for (const show of demoShows) {
    await run(
      'INSERT INTO tracked_shows (user_id, tmdb_id, title, poster_path, total_episodes, status) VALUES (?, ?, ?, ?, ?, ?)',
      userId, show.tmdb_id, show.title, show.poster_path, show.total_episodes, 'watching'
    );
  }

  const watched = [
    [81189, 1, 1, 58], [81189, 1, 2, 48], [81189, 1, 3, 48],
    [121361, 1, 1, 62], [121361, 1, 2, 56],
    [305288, 1, 1, 49], [305288, 1, 2, 55], [305288, 1, 3, 51],
    [371028, 1, 1, 41], [371028, 1, 2, 41],
  ];

  for (const [showId, season, ep, runtime] of watched) {
    await run(
      'INSERT INTO watched_episodes (user_id, show_tmdb_id, season_number, episode_number, runtime) VALUES (?, ?, ?, ?, ?)',
      userId, showId, season, ep, runtime
    );
  }

  const demoMovies = [
    { tmdb_id: 247, title: 'Fight Club', poster_path: 'https://artworks.thetvdb.com/banners/movies/247/posters/5f61', runtime: 139, watched: 1 },
    { tmdb_id: 113, title: 'Inception', poster_path: 'https://artworks.thetvdb.com/banners/movies/113/posters/2195', runtime: 148, watched: 1 },
    { tmdb_id: 287533, title: 'Oppenheimer', poster_path: 'https://artworks.thetvdb.com/banners/v4/movie/287533/posters', runtime: 180, watched: 0, release_date: '2023-07-21' },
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
    userId, 'episode', '81189-1-1', 'What an opening. That RV scene is iconic.'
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
