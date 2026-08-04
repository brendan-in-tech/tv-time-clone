import { Router } from 'express';
import { get, all, run } from '../db.js';
import * as media from '../media.js';

const router = Router();
const USER_ID = 1; // demo user

async function getUserStats(userId) {
  const episodes = await get(
    'SELECT COUNT(*)::int as count, COALESCE(SUM(runtime), 0)::int as minutes FROM watched_episodes WHERE user_id = ?',
    userId
  );

  const movies = await get(
    'SELECT COUNT(*)::int as count, COALESCE(SUM(runtime), 0)::int as minutes FROM tracked_movies WHERE user_id = ? AND watched = 1',
    userId
  );

  const shows = await get('SELECT COUNT(*)::int as count FROM tracked_shows WHERE user_id = ?', userId);
  const badges = await all('SELECT badge_key, earned_at FROM badges WHERE user_id = ?', userId);

  const tvHours = Math.floor((episodes.minutes || 0) / 60);
  const tvMins = (episodes.minutes || 0) % 60;
  const movieHours = Math.floor((movies.minutes || 0) / 60);
  const movieMins = (movies.minutes || 0) % 60;

  return {
    episodes_watched: episodes.count,
    movies_watched: movies.count,
    shows_tracked: shows.count,
    tv_time: { hours: tvHours, minutes: tvMins, total_minutes: episodes.minutes },
    movie_time: { hours: movieHours, minutes: movieMins, total_minutes: movies.minutes },
    badges,
  };
}

async function showProgress(userId, showTmdbId, totalEpisodes) {
  const watched = await get(
    'SELECT COUNT(*)::int as count FROM watched_episodes WHERE user_id = ? AND show_tmdb_id = ?',
    userId, showTmdbId
  );
  const total = totalEpisodes || 1;
  return {
    watched: watched.count,
    total,
    percent: Math.round((watched.count / total) * 100),
  };
}

async function awardBadge(userId, badgeKey) {
  try {
    await run(
      'INSERT INTO badges (user_id, badge_key) VALUES (?, ?) ON CONFLICT (user_id, badge_key) DO NOTHING',
      userId, badgeKey
    );
  } catch { /* ignore */ }
}

// --- Shows ---

router.get('/shows', async (req, res) => {
  const shows = await all(
    'SELECT * FROM tracked_shows WHERE user_id = ? ORDER BY added_at DESC',
    USER_ID
  );

  const result = await Promise.all(shows.map(async show => ({
    ...show,
    progress: await showProgress(USER_ID, show.tmdb_id, show.total_episodes),
    poster_url: media.posterUrl(show.poster_path),
  })));

  res.json(result);
});

router.post('/shows', async (req, res) => {
  const { tmdb_id, title, poster_path, total_episodes } = req.body;
  try {
    await run(
      'INSERT INTO tracked_shows (user_id, tmdb_id, title, poster_path, total_episodes) VALUES (?, ?, ?, ?, ?)',
      USER_ID, tmdb_id, title, poster_path, total_episodes || 0
    );
    await awardBadge(USER_ID, 'first_show');
    res.json({ success: true });
  } catch {
    res.status(409).json({ error: 'Show already tracked' });
  }
});

router.delete('/shows/:tmdbId', async (req, res) => {
  await run('DELETE FROM watched_episodes WHERE user_id = ? AND show_tmdb_id = ?', USER_ID, req.params.tmdbId);
  await run('DELETE FROM tracked_shows WHERE user_id = ? AND tmdb_id = ?', USER_ID, req.params.tmdbId);
  res.json({ success: true });
});

router.get('/shows/upcoming', async (req, res) => {
  const shows = await all('SELECT * FROM tracked_shows WHERE user_id = ?', USER_ID);
  const upcoming = await Promise.all(shows.map(async show => {
    const progress = await showProgress(USER_ID, show.tmdb_id, show.total_episodes);
    return {
      ...show,
      poster_url: media.posterUrl(show.poster_path),
      next_episode: {
        season: 1,
        episode: progress.watched + 1,
        air_date: new Date(Date.now() + 86400000 * 3).toISOString().split('T')[0],
      },
      progress,
    };
  }));
  res.json(upcoming);
});

router.get('/shows/:tmdbId', async (req, res) => {
  const tracked = await get(
    'SELECT * FROM tracked_shows WHERE user_id = ? AND tmdb_id = ?',
    USER_ID, req.params.tmdbId
  );

  const details = await media.getShowDetails(Number(req.params.tmdbId));
  if (!details) return res.status(404).json({ error: 'Show not found' });

  const watched = await all(
    'SELECT season_number, episode_number FROM watched_episodes WHERE user_id = ? AND show_tmdb_id = ?',
    USER_ID, req.params.tmdbId
  );

  const watchedSet = new Set(watched.map(w => `${w.season_number}-${w.episode_number}`));

  res.json({
    ...details,
    tracked: Boolean(tracked),
    progress: await showProgress(USER_ID, req.params.tmdbId, details.number_of_episodes || tracked?.total_episodes),
    watched_episodes: watched,
    watched_set: [...watchedSet],
    poster_url: media.posterUrl(details.poster_path),
    backdrop_url: media.backdropUrl(details.backdrop_path),
  });
});

router.get('/shows/:tmdbId/season/:seasonNum', async (req, res) => {
  const season = await media.getShowSeason(Number(req.params.tmdbId), Number(req.params.seasonNum));
  if (!season) return res.status(404).json({ error: 'Season not found' });

  const watched = await all(
    'SELECT episode_number FROM watched_episodes WHERE user_id = ? AND show_tmdb_id = ? AND season_number = ?',
    USER_ID, req.params.tmdbId, req.params.seasonNum
  );

  const watchedEps = new Set(watched.map(w => w.episode_number));

  res.json({ ...season, watched_episodes: [...watchedEps] });
});

router.post('/shows/:tmdbId/episodes/watch', async (req, res) => {
  const { season_number, episode_number, runtime } = req.body;
  const showTmdbId = Number(req.params.tmdbId);

  await run(
    `INSERT INTO watched_episodes (user_id, show_tmdb_id, season_number, episode_number, runtime)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT (user_id, show_tmdb_id, season_number, episode_number) DO NOTHING`,
    USER_ID, showTmdbId, season_number, episode_number, runtime || 45
  );

  const count = await get(
    'SELECT COUNT(*)::int as c FROM watched_episodes WHERE user_id = ? AND show_tmdb_id = ?',
    USER_ID, showTmdbId
  );

  if (count.c >= 5) await awardBadge(USER_ID, 'binge_watcher');

  res.json({ success: true, watched: count.c });
});

router.delete('/shows/:tmdbId/episodes/watch', async (req, res) => {
  const { season_number, episode_number } = req.body;
  await run(
    'DELETE FROM watched_episodes WHERE user_id = ? AND show_tmdb_id = ? AND season_number = ? AND episode_number = ?',
    USER_ID, req.params.tmdbId, season_number, episode_number
  );
  res.json({ success: true });
});

// --- Movies ---

router.get('/movies', async (req, res) => {
  const movies = await all(
    'SELECT * FROM tracked_movies WHERE user_id = ? ORDER BY added_at DESC',
    USER_ID
  );

  res.json(movies.map(m => ({ ...m, poster_url: media.posterUrl(m.poster_path) })));
});

router.post('/movies', async (req, res) => {
  const { tmdb_id, title, poster_path, runtime, release_date } = req.body;
  try {
    await run(
      'INSERT INTO tracked_movies (user_id, tmdb_id, title, poster_path, runtime, release_date) VALUES (?, ?, ?, ?, ?, ?)',
      USER_ID, tmdb_id, title, poster_path, runtime || 0, release_date || null
    );
    await awardBadge(USER_ID, 'first_movie');
    res.json({ success: true });
  } catch {
    res.status(409).json({ error: 'Movie already tracked' });
  }
});

router.delete('/movies/:tmdbId', async (req, res) => {
  await run('DELETE FROM tracked_movies WHERE user_id = ? AND tmdb_id = ?', USER_ID, req.params.tmdbId);
  res.json({ success: true });
});

router.get('/movies/:tmdbId', async (req, res) => {
  const tracked = await get(
    'SELECT * FROM tracked_movies WHERE user_id = ? AND tmdb_id = ?',
    USER_ID, req.params.tmdbId
  );

  const details = await media.getMovieDetails(Number(req.params.tmdbId));
  if (!details) return res.status(404).json({ error: 'Movie not found' });

  res.json({
    ...details,
    tracked: Boolean(tracked),
    watched: tracked?.watched === 1,
    poster_url: media.posterUrl(details.poster_path),
    backdrop_url: media.backdropUrl(details.backdrop_path),
  });
});

router.post('/movies/:tmdbId/watch', async (req, res) => {
  await run(
    'UPDATE tracked_movies SET watched = 1, status = ? WHERE user_id = ? AND tmdb_id = ?',
    'watched', USER_ID, req.params.tmdbId
  );
  res.json({ success: true });
});

router.delete('/movies/:tmdbId/watch', async (req, res) => {
  await run(
    'UPDATE tracked_movies SET watched = 0, status = ? WHERE user_id = ? AND tmdb_id = ?',
    'watchlist', USER_ID, req.params.tmdbId
  );
  res.json({ success: true });
});

// --- Discover ---

router.get('/discover/trending', async (req, res) => {
  const { type = 'tv' } = req.query;
  const results = await media.getTrending(type === 'movie' ? 'movie' : 'tv');
  res.json(results.map(item => ({
    ...item,
    poster_url: media.posterUrl(item.poster_path),
    title: item.title || item.name,
  })));
});

router.get('/discover/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.json([]);
  const results = await media.searchMulti(q);
  res.json(results.map(item => ({
    ...item,
    poster_url: media.posterUrl(item.poster_path),
    title: item.title || item.name,
  })));
});

router.get('/discover/shows', async (req, res) => {
  const results = await media.discoverShows({ genre: req.query.genre, status: req.query.status });
  res.json(results.map(s => ({ ...s, poster_url: media.posterUrl(s.poster_path), title: s.name })));
});

router.get('/discover/movies', async (req, res) => {
  const results = await media.discoverMovies({ genre: req.query.genre });
  res.json(results.map(m => ({ ...m, poster_url: media.posterUrl(m.poster_path) })));
});

router.get('/discover/genres', async (req, res) => {
  const type = req.query.type || 'tv';
  const genres = await media.getGenres(type);
  res.json(genres);
});

router.get('/discover/recommendations', async (req, res) => {
  const shows = await get('SELECT tmdb_id FROM tracked_shows WHERE user_id = ? LIMIT 1', USER_ID);
  const showId = shows?.tmdb_id || 81189;
  const results = await media.getRecommendations(showId);
  res.json(results.map(s => ({ ...s, poster_url: media.posterUrl(s.poster_path), title: s.name })));
});

// --- Social ---

router.get('/comments/:mediaType/:mediaId', async (req, res) => {
  const comments = await all(`
    SELECT c.*, u.display_name, u.avatar_color
    FROM comments c JOIN users u ON c.user_id = u.id
    WHERE c.media_type = ? AND c.media_id = ?
    ORDER BY c.created_at DESC LIMIT 50
  `, req.params.mediaType, req.params.mediaId);

  res.json(comments);
});

router.post('/comments', async (req, res) => {
  const { media_type, media_id, body } = req.body;
  const result = await run(
    'INSERT INTO comments (user_id, media_type, media_id, body) VALUES (?, ?, ?, ?) RETURNING id',
    USER_ID, media_type, media_id, body
  );
  await awardBadge(USER_ID, 'community_member');
  res.json({ id: result.lastInsertRowid });
});

router.post('/ratings/episode', async (req, res) => {
  const { show_tmdb_id, season_number, episode_number, rating, emotion } = req.body;
  await run(`
    INSERT INTO episode_ratings (user_id, show_tmdb_id, season_number, episode_number, rating, emotion)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT (user_id, show_tmdb_id, season_number, episode_number)
    DO UPDATE SET rating = EXCLUDED.rating, emotion = EXCLUDED.emotion
  `, USER_ID, show_tmdb_id, season_number, episode_number, rating, emotion);
  await awardBadge(USER_ID, 'first_rating');
  res.json({ success: true });
});

router.get('/ratings/episode/:showId/:season/:episode', async (req, res) => {
  const rating = await get(
    'SELECT rating, emotion FROM episode_ratings WHERE user_id = ? AND show_tmdb_id = ? AND season_number = ? AND episode_number = ?',
    USER_ID, req.params.showId, req.params.season, req.params.episode
  );
  res.json(rating || {});
});

router.post('/ratings/movie', async (req, res) => {
  const { movie_tmdb_id, rating, emotion } = req.body;
  await run(`
    INSERT INTO movie_ratings (user_id, movie_tmdb_id, rating, emotion)
    VALUES (?, ?, ?, ?)
    ON CONFLICT (user_id, movie_tmdb_id) DO UPDATE SET rating = EXCLUDED.rating, emotion = EXCLUDED.emotion
  `, USER_ID, movie_tmdb_id, rating, emotion);
  await awardBadge(USER_ID, 'first_rating');
  res.json({ success: true });
});

router.post('/votes/character', async (req, res) => {
  const { show_tmdb_id, character_name } = req.body;
  await run(`
    INSERT INTO character_votes (user_id, show_tmdb_id, character_name) VALUES (?, ?, ?)
    ON CONFLICT (user_id, show_tmdb_id, character_name) DO UPDATE SET character_name = EXCLUDED.character_name
  `, USER_ID, show_tmdb_id, character_name);
  res.json({ success: true });
});

router.get('/votes/character/:showId', async (req, res) => {
  const votes = await all(`
    SELECT character_name, COUNT(*)::int as count FROM character_votes
    WHERE show_tmdb_id = ? GROUP BY character_name ORDER BY count DESC
  `, req.params.showId);
  const userVote = await get(
    'SELECT character_name FROM character_votes WHERE user_id = ? AND show_tmdb_id = ?',
    USER_ID, req.params.showId
  );
  res.json({ votes, user_vote: userVote?.character_name });
});

// --- Lists ---

router.get('/lists', async (req, res) => {
  const lists = await all('SELECT * FROM custom_lists WHERE user_id = ? ORDER BY created_at DESC', USER_ID);
  const withItems = await Promise.all(lists.map(async list => {
    const items = await all('SELECT * FROM list_items WHERE list_id = ?', list.id);
    return {
      ...list,
      items: items.map(i => ({ ...i, poster_url: media.posterUrl(i.poster_path) })),
      item_count: items.length,
    };
  }));
  res.json(withItems);
});

router.post('/lists', async (req, res) => {
  const { name, description } = req.body;
  const result = await run(
    'INSERT INTO custom_lists (user_id, name, description) VALUES (?, ?, ?) RETURNING id',
    USER_ID, name, description || ''
  );
  res.json({ id: result.lastInsertRowid });
});

router.post('/lists/:id/items', async (req, res) => {
  const { media_type, tmdb_id, title, poster_path } = req.body;
  try {
    await run(
      'INSERT INTO list_items (list_id, media_type, tmdb_id, title, poster_path) VALUES (?, ?, ?, ?, ?)',
      req.params.id, media_type, tmdb_id, title, poster_path
    );
    res.json({ success: true });
  } catch {
    res.status(409).json({ error: 'Item already in list' });
  }
});

// --- Profile ---

router.get('/profile', async (req, res) => {
  const user = await get('SELECT id, username, display_name, avatar_color, created_at FROM users WHERE id = ?', USER_ID);
  const stats = await getUserStats(USER_ID);
  const recentShowsRaw = await all(
    'SELECT * FROM tracked_shows WHERE user_id = ? ORDER BY added_at DESC LIMIT 6',
    USER_ID
  );
  const recentShows = await Promise.all(recentShowsRaw.map(async s => ({
    ...s,
    poster_url: media.posterUrl(s.poster_path),
    progress: await showProgress(USER_ID, s.tmdb_id, s.total_episodes),
  })));

  res.json({ user, stats, recent_shows: recentShows });
});

router.get('/notifications', async (req, res) => {
  let notifications = await all(
    'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20',
    USER_ID
  );

  if (notifications.length === 0) {
    const demo = [
      { type: 'episode', title: 'Stranger Things S5E1', body: 'New episode airing tomorrow at 9 PM', read: 0 },
      { type: 'trending', title: 'Arcane is trending', body: 'See what fans are saying', read: 0 },
      { type: 'friend', title: 'New follower', body: 'tvfan42 started following you', read: 1 },
    ];
    for (const n of demo) {
      await run(
        'INSERT INTO notifications (user_id, type, title, body, read) VALUES (?, ?, ?, ?, ?)',
        USER_ID, n.type, n.title, n.body, n.read
      );
    }
    notifications = await all(
      'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC',
      USER_ID
    );
  }

  res.json(notifications);
});

router.get('/health', (req, res) => {
  res.json({ status: 'ok', provider: media.getProviderName(), database: 'neon' });
});

export default router;
