import * as tvdb from './tvdb.js';
import * as tmdb from './tmdb.js';

function resolveProvider() {
  if (tvdb.hasApiKey()) return tvdb;
  if (tmdb.hasApiKey()) return tmdb;
  return tmdb;
}

export function hasApiKey() {
  return tvdb.hasApiKey() || tmdb.hasApiKey();
}

export function getProviderName() {
  if (tvdb.hasApiKey()) return 'tvdb';
  if (tmdb.hasApiKey()) return 'tmdb';
  return 'demo';
}

export function posterUrl(path, size) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return tmdb.posterUrl(path, size);
}

export function backdropUrl(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return tmdb.backdropUrl(path);
}

export async function searchMulti(query) {
  return resolveProvider().searchMulti(query);
}

export async function getTrending(type) {
  const provider = resolveProvider();
  return provider.getTrending(type === 'movie' ? 'movie' : 'tv');
}

export async function discoverShows(opts) {
  return resolveProvider().discoverShows(opts);
}

export async function discoverMovies(opts) {
  return resolveProvider().discoverMovies(opts);
}

export async function getShowDetails(id) {
  return resolveProvider().getShowDetails(id);
}

export async function getMovieDetails(id) {
  return resolveProvider().getMovieDetails(id);
}

export async function getShowSeason(showId, seasonNum) {
  return resolveProvider().getShowSeason(showId, seasonNum);
}

export async function getGenres(type) {
  return resolveProvider().getGenres(type);
}

export async function getRecommendations(showId) {
  return resolveProvider().getRecommendations(showId);
}
