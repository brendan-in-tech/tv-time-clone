const TVDB_BASE = 'https://api4.thetvdb.com/v4';

let cachedToken = null;
let tokenExpiry = 0;

function getApiKey() {
  return process.env.TVDB_API_KEY
    || (process.env.TMDB_API_KEY?.includes('-') ? process.env.TMDB_API_KEY : null);
}

export function hasApiKey() {
  const key = getApiKey();
  return Boolean(key && key !== 'your_tvdb_api_key_here');
}

async function getToken() {
  if (cachedToken && Date.now() < tokenExpiry) return cachedToken;

  const apikey = getApiKey();
  const body = { apikey };
  if (process.env.TVDB_PIN) body.pin = process.env.TVDB_PIN;

  const res = await fetch(`${TVDB_BASE}/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'TheTVDB login failed');
  }

  const { data } = await res.json();
  cachedToken = data.token;
  tokenExpiry = Date.now() + 29 * 24 * 60 * 60 * 1000;
  return cachedToken;
}

async function tvdbFetch(path, params = {}) {
  if (!hasApiKey()) return null;
  try {
    const token = await getToken();
    const url = new URL(`${TVDB_BASE}${path}`);
    for (const [k, v] of Object.entries(params)) {
      if (v != null && v !== '') url.searchParams.set(k, v);
    }
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export function posterUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return path;
}

export function backdropUrl(path) {
  return posterUrl(path);
}

function pickPoster(artworks = [], fallback) {
  const poster = artworks.find(a => a.type === 2) || artworks[0];
  return poster?.image || fallback || null;
}

function pickFanart(artworks = []) {
  const fanart = artworks.find(a => a.type === 3) || artworks.find(a => a.type === 15);
  return fanart?.image || null;
}

function normalizeCharacter(c) {
  return {
    name: c.peopleType || c.personName || c.name,
    character: c.name || c.characterName,
    profile_path: c.image || c.personImgURL || null,
  };
}

function normalizeEpisode(ep) {
  return {
    id: ep.id,
    episode_number: ep.number,
    season_number: ep.seasonNumber,
    name: ep.name,
    overview: ep.overview || '',
    runtime: ep.runtime || 0,
    air_date: ep.aired || null,
  };
}

function normalizeSeriesListItem(item) {
  const id = Number(item.tvdb_id || String(item.id).replace('series-', ''));
  return {
    id,
    name: item.name,
    title: item.name,
    overview: item.overview || '',
    poster_path: item.image_url || item.thumbnail,
    first_air_date: item.first_air_time || item.year,
    vote_average: item.score ? item.score / 10000 : null,
    media_type: 'tv',
  };
}

function normalizeMovieListItem(item) {
  const id = Number(item.tvdb_id || String(item.id).replace('movies-', '').replace('movie-', ''));
  return {
    id,
    title: item.name,
    name: item.name,
    overview: item.overview || '',
    poster_path: item.image_url || item.thumbnail,
    release_date: item.year ? `${item.year}-01-01` : null,
    vote_average: item.score ? item.score / 10000 : null,
    media_type: 'movie',
  };
}

function normalizeSeriesExtended(data) {
  const seasons = (data.seasons || [])
    .filter(s => s.number != null && s.number > 0)
    .map(s => ({
      season_number: s.number,
      episode_count: s.episodes?.length || 0,
      name: s.name || `Season ${s.number}`,
    }));

  const episodeCount = seasons.reduce((sum, s) => sum + (s.episode_count || 0), 0) || data.episodes?.length || 0;

  return {
    id: data.id,
    name: data.name,
    overview: data.overview || '',
    first_air_date: data.firstAired || (data.year ? `${data.year}-01-01` : null),
    status: data.status?.name || data.status || 'Unknown',
    number_of_seasons: seasons.length,
    number_of_episodes: episodeCount,
    poster_path: pickPoster(data.artworks, data.image),
    backdrop_path: pickFanart(data.artworks) || data.image,
    genres: asArray(data.genres).map(g => ({ id: g.id, name: g.name })),
    networks: data.originalNetwork ? [{ name: data.originalNetwork.name || data.originalNetwork }] : [],
    seasons,
    credits: {
      cast: asArray(data.characters).slice(0, 20).map(normalizeCharacter),
    },
    'watch/providers': buildWatchProviders(data),
  };
}

function normalizeMovieExtended(data) {
  return {
    id: data.id,
    title: data.name,
    overview: data.overview || '',
    release_date: data.first_release?.Date || data.releases?.[0]?.date || (data.year ? `${data.year}-01-01` : null),
    runtime: data.runtime || 0,
    status: data.status?.name || 'Released',
    poster_path: pickPoster(data.artworks, data.image),
    backdrop_path: pickFanart(data.artworks) || data.image,
    genres: asArray(data.genres).map(g => ({ id: g.id, name: g.name })),
    credits: {
      cast: asArray(data.characters).slice(0, 20).map(normalizeCharacter),
    },
    'watch/providers': buildWatchProviders(data),
  };
}

function asArray(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'object') return Object.values(value).flat().filter(Boolean);
  return [];
}

function buildWatchProviders(data) {
  const companies = asArray(data.companies);
  const studios = companies.filter(c => c.companyType?.companyTypeName === 'Studio' || c.type === 3);
  const networks = data.originalNetwork ? [data.originalNetwork] : asArray(data.companies?.network);
  const names = [...networks, ...studios].map(c => c.name).filter(Boolean);
  if (!names.length) return { results: {} };
  return {
    results: {
      US: {
        flatrate: names.slice(0, 3).map(name => ({ provider_name: name })),
      },
    },
  };
}

export async function searchMulti(query) {
  const [seriesRes, movieRes] = await Promise.all([
    tvdbFetch('/search', { query, type: 'series', limit: 10 }),
    tvdbFetch('/search', { query, type: 'movie', limit: 10 }),
  ]);

  const results = [
    ...(seriesRes?.data || []).map(normalizeSeriesListItem),
    ...(movieRes?.data || []).map(normalizeMovieListItem),
  ];
  return results.slice(0, 20);
}

export async function getTrending(type = 'tv') {
  if (type === 'movie') {
    const data = await tvdbFetch('/movies/filter', { country: 'usa', lang: 'eng', sort: 'score', sortType: 'desc' });
    return (data?.data || []).slice(0, 20).map(item => normalizeMovieListItem({
      ...item,
      tvdb_id: item.id,
      image_url: item.image,
      name: item.name,
    }));
  }

  const data = await tvdbFetch('/series/filter', { country: 'usa', lang: 'eng', sort: 'score', sortType: 'desc' });
  return (data?.data || []).slice(0, 20).map(item => normalizeSeriesListItem({
    ...item,
    tvdb_id: item.id,
    image_url: item.image,
    name: item.name,
  }));
}

export async function discoverShows({ genre, status } = {}) {
  const params = { country: 'usa', lang: 'eng', sort: 'score', sortType: 'desc' };
  if (genre) params.genre = genre;
  if (status === 'ongoing') params.status = 1;
  if (status === 'ended') params.status = 3;

  const data = await tvdbFetch('/series/filter', params);
  return (data?.data || []).slice(0, 20).map(item => normalizeSeriesListItem({
    ...item,
    tvdb_id: item.id,
    image_url: item.image,
    name: item.name,
  }));
}

export async function discoverMovies({ genre } = {}) {
  const params = { country: 'usa', lang: 'eng', sort: 'score', sortType: 'desc' };
  if (genre) params.genre = genre;
  const data = await tvdbFetch('/movies/filter', params);
  return (data?.data || []).slice(0, 20).map(item => normalizeMovieListItem({
    ...item,
    tvdb_id: item.id,
    image_url: item.image,
    name: item.name,
  }));
}

export async function getShowDetails(id) {
  const data = await tvdbFetch(`/series/${id}/extended`);
  if (!data?.data) return null;
  return normalizeSeriesExtended(data.data);
}

export async function getMovieDetails(id) {
  const data = await tvdbFetch(`/movies/${id}/extended`);
  if (!data?.data) return null;
  return normalizeMovieExtended(data.data);
}

export async function getShowSeason(showId, seasonNumber) {
  const data = await tvdbFetch(`/series/${showId}/episodes/default`, { page: 0, season: seasonNumber });
  if (!data?.data?.episodes) return null;

  return {
    season_number: seasonNumber,
    name: `Season ${seasonNumber}`,
    episodes: data.data.episodes.map(normalizeEpisode),
  };
}

export async function getGenres(type = 'tv') {
  const data = await tvdbFetch('/genres', { language: 'eng' });
  const genres = data?.data || [];
  if (type === 'movie') {
    return genres.filter(g => g.name).slice(0, 20);
  }
  return genres.filter(g => g.name).slice(0, 20);
}

export async function getRecommendations(showId) {
  const show = await getShowDetails(showId);
  if (!show?.genres?.length) return getTrending('tv').then(r => r.filter(s => s.id !== showId).slice(0, 6));

  const genreId = show.genres[0].id;
  const data = await tvdbFetch('/series/filter', {
    country: 'usa', lang: 'eng', genre: genreId, sort: 'score', sortType: 'desc',
  });

  return (data?.data || [])
    .filter(item => item.id !== Number(showId))
    .slice(0, 6)
    .map(item => normalizeSeriesListItem({
      ...item,
      tvdb_id: item.id,
      image_url: item.image,
      name: item.name,
    }));
}

export function getProviderName() {
  return 'tvdb';
}
