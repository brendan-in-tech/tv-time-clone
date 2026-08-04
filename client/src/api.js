import { getApiBase } from './capacitor-init.js';

async function request(path, options = {}) {
  const res = await fetch(`${getApiBase()}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

export const api = {
  health: () => request('/health'),
  shows: {
    list: () => request('/shows'),
    get: (id) => request(`/shows/${id}`),
    add: (data) => request('/shows', { method: 'POST', body: JSON.stringify(data) }),
    remove: (id) => request(`/shows/${id}`, { method: 'DELETE' }),
    season: (id, num) => request(`/shows/${id}/season/${num}`),
    watch: (id, data) => request(`/shows/${id}/episodes/watch`, { method: 'POST', body: JSON.stringify(data) }),
    unwatch: (id, data) => request(`/shows/${id}/episodes/watch`, { method: 'DELETE', body: JSON.stringify(data) }),
    upcoming: () => request('/shows/upcoming'),
  },
  movies: {
    list: () => request('/movies'),
    get: (id) => request(`/movies/${id}`),
    add: (data) => request('/movies', { method: 'POST', body: JSON.stringify(data) }),
    remove: (id) => request(`/movies/${id}`, { method: 'DELETE' }),
    watch: (id) => request(`/movies/${id}/watch`, { method: 'POST' }),
    unwatch: (id) => request(`/movies/${id}/watch`, { method: 'DELETE' }),
  },
  discover: {
    trending: (type) => request(`/discover/trending?type=${type}`),
    search: (q) => request(`/discover/search?q=${encodeURIComponent(q)}`),
    shows: (params) => request(`/discover/shows?${new URLSearchParams(params)}`),
    movies: (params) => request(`/discover/movies?${new URLSearchParams(params)}`),
    genres: (type) => request(`/discover/genres?type=${type}`),
    recommendations: () => request('/discover/recommendations'),
  },
  social: {
    comments: (type, id) => request(`/comments/${type}/${id}`),
    postComment: (data) => request('/comments', { method: 'POST', body: JSON.stringify(data) }),
    rateEpisode: (data) => request('/ratings/episode', { method: 'POST', body: JSON.stringify(data) }),
    getEpisodeRating: (showId, s, e) => request(`/ratings/episode/${showId}/${s}/${e}`),
    rateMovie: (data) => request('/ratings/movie', { method: 'POST', body: JSON.stringify(data) }),
    voteCharacter: (data) => request('/votes/character', { method: 'POST', body: JSON.stringify(data) }),
    getCharacterVotes: (showId) => request(`/votes/character/${showId}`),
  },
  lists: {
    all: () => request('/lists'),
    create: (data) => request('/lists', { method: 'POST', body: JSON.stringify(data) }),
    addItem: (listId, data) => request(`/lists/${listId}/items`, { method: 'POST', body: JSON.stringify(data) }),
  },
  profile: () => request('/profile'),
  notifications: () => request('/notifications'),
};

export function posterFallback(title) {
  const colors = ['#7c5cfc', '#ffd633', '#3dd68c', '#ff5c5c', '#5c9cff'];
  const c = colors[(title?.charCodeAt(0) || 0) % colors.length];
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="200" height="300"><rect fill="${c}" width="200" height="300" rx="8"/><text x="100" y="150" text-anchor="middle" fill="#fff" font-size="14" font-family="sans-serif">${(title || '?').slice(0, 12)}</text></svg>`)}`;
}

export function imgCastSrc(path) {
  if (!path) return null;
  if (path.startsWith('http')) return path;
  return `https://image.tmdb.org/t/p/w185${path}`;
}

export function imgSrc(url, title) {
  return url || posterFallback(title);
}

export function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function formatRuntime(minutes) {
  if (!minutes) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}

export function formatTvTime(hours, minutes) {
  if (hours > 24) {
    const days = Math.floor(hours / 24);
    const h = hours % 24;
    return `${days}d ${h}h`;
  }
  return `${hours}h ${minutes}m`;
}

const EMOTIONS = ['😍', '😂', '😢', '😱', '🤯', '😡', '🥲', '💀'];

export { EMOTIONS };
