import { getCurrentTab } from '../router.js';
import { escapeHtml, imgSrc } from '../api.js';
import { icons } from './icons.js';

const TABS = [
  { id: 'shows', label: 'Shows', path: '/shows', icon: icons.shows },
  { id: 'movies', label: 'Movies', path: '/movies', icon: icons.movies },
  { id: 'discover', label: 'Discover', path: '/discover', icon: icons.discover },
  { id: 'profile', label: 'Profile', path: '/profile', icon: icons.profile },
];

export function bottomNav() {
  const active = getCurrentTab();
  return `
    <nav class="fixed bottom-0 left-0 right-0 max-w-lg mx-auto bg-tv-bg border-t border-tv-border z-50 safe-bottom" aria-label="Main navigation">
      <div class="flex justify-around items-stretch h-[58px]">
        ${TABS.map(tab => `
          <a href="#${tab.path}" data-nav="${tab.path}"
             class="interactive flex flex-col items-center justify-center gap-0.5 flex-1 min-h-11 ${active === tab.id ? 'tab-active' : 'tab-inactive'}"
             ${active === tab.id ? 'aria-current="page"' : ''}>
            <span class="tv-nav-icon">${tab.icon}</span>
            <span class="text-[10px] font-semibold">${tab.label}</span>
          </a>
        `).join('')}
      </div>
    </nav>
  `;
}

export function header(title, { back, action, backLabel = 'Go back' } = {}) {
  return `
    <header class="sticky top-0 z-40 bg-tv-bg px-4 py-3 flex items-center gap-3">
      ${back ? `<button type="button" data-nav="${back}" class="btn-icon text-tv-yellow text-xl leading-none" aria-label="${escapeHtml(backLabel)}">‹</button>` : ''}
      <h1 class="flex-1 text-xl font-bold truncate">${escapeHtml(title)}</h1>
      ${action || ''}
    </header>
  `;
}

export function tvTabs(tabs, activeId) {
  return `
    <div class="tv-tabs" role="tablist">
      ${tabs.map(t => `
        <button type="button" role="tab" data-nav="${t.path}"
          class="tv-tab ${activeId === t.id ? 'tv-tab--active' : ''}"
          ${activeId === t.id ? 'aria-selected="true"' : 'aria-selected="false"'}>
          ${escapeHtml(t.label)}
        </button>
      `).join('')}
    </div>
  `;
}

export function viewToggle(active = 'poster') {
  return `
    <div class="view-toggle" role="group" aria-label="View mode">
      <button type="button" data-action="set-view" data-view="poster"
        class="view-toggle__btn ${active === 'poster' ? 'view-toggle__btn--active' : ''}"
        aria-label="Poster view" aria-pressed="${active === 'poster'}">${icons.grid}</button>
      <button type="button" data-action="set-view" data-view="list"
        class="view-toggle__btn ${active === 'list' ? 'view-toggle__btn--active' : ''}"
        aria-label="List view" aria-pressed="${active === 'list'}">${icons.list}</button>
    </div>
  `;
}

export function progressBar(percent, { label = 'Watch progress' } = {}) {
  const value = Math.min(Math.round(percent || 0), 100);
  return `
    <div class="progress-bar" role="progressbar" aria-valuenow="${value}" aria-valuemin="0" aria-valuemax="100" aria-label="${escapeHtml(label)}">
      <div class="progress-fill" style="width: ${value}%"></div>
    </div>
  `;
}

export function posterCard(item, { href, progress, badge } = {}) {
  const title = item.title || item.name || 'Untitled';
  const path = href || (item.media_type === 'movie'
    ? `/movie/${item.id || item.tmdb_id}`
    : `/show/${item.id || item.tmdb_id}`);

  return `
    <a href="#${path}" data-nav="${path}" class="poster-card" aria-label="${escapeHtml(title)}">
      <img src="${escapeHtml(imgSrc(item.poster_url, title))}" alt="" class="w-full h-full object-cover" loading="lazy" width="200" height="300"
           onerror="this.style.display='none'" />
      ${progress != null ? `<div class="tv-poster-progress">${progressBar(progress, { label: `${title} progress` })}</div>` : ''}
      ${badge ? `<span class="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-tv-yellow text-black text-xs font-bold flex items-center justify-center" aria-hidden="true">✓</span>` : ''}
    </a>
  `;
}

export function continueWatchingCard({ href, posterUrl, title, subtitle, progress }) {
  return `
    <a href="#${href}" data-nav="${href}" class="continue-card interactive">
      <img src="${escapeHtml(imgSrc(posterUrl, title))}" class="w-14 rounded-poster object-cover aspect-[2/3] shrink-0" alt="" loading="lazy" width="56" height="84" />
      <div class="flex-1 min-w-0 flex flex-col justify-center">
        <p class="text-[10px] font-bold uppercase tracking-wider text-tv-yellow mb-0.5">Continue watching</p>
        <p class="font-bold text-sm truncate">${escapeHtml(title)}</p>
        <p class="text-xs text-tv-muted mt-0.5">${escapeHtml(subtitle)}</p>
        ${progress != null ? `<div class="mt-2">${progressBar(progress)}</div>` : ''}
      </div>
    </a>
  `;
}

export function listRow({ href, posterUrl, posterTitle, title, subtitle, progress, showCheck, watched }) {
  return `
    <a href="#${href}" data-nav="${href}" class="list-row items-center">
      ${showCheck ? `<span class="ep-toggle shrink-0 pointer-events-none ${watched ? 'ep-toggle--watched' : 'ep-toggle--unwatched'}" aria-hidden="true">${watched ? '✓' : ''}</span>` : ''}
      <img src="${escapeHtml(imgSrc(posterUrl, posterTitle))}" class="w-11 rounded-poster object-cover aspect-[2/3] shrink-0" alt="" loading="lazy" width="44" height="66" />
      <div class="flex-1 min-w-0">
        <p class="font-semibold text-sm truncate">${escapeHtml(title)}</p>
        ${subtitle ? `<p class="text-xs text-tv-muted mt-0.5">${escapeHtml(subtitle)}</p>` : ''}
        ${progress != null ? `<div class="mt-1.5">${progressBar(progress)}</div>` : ''}
      </div>
    </a>
  `;
}

export function tvClock(hours, minutes, subtitle = 'estimated watch time') {
  const display = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
  return `
    <div class="tv-clock">
      <div class="flex items-center justify-center gap-1.5 tv-clock__label">
        ${icons.clock}
        <span>TV Time</span>
      </div>
      <p class="tv-clock__time">${escapeHtml(display)}</p>
      <p class="tv-clock__sub">${escapeHtml(subtitle)}</p>
    </div>
  `;
}

export function statGrid(stats) {
  return `
    <div class="stat-grid">
      ${stats.map(s => `
        <div class="stat-cell">
          <p class="stat-cell__value">${escapeHtml(String(s.value))}</p>
          <p class="stat-cell__label">${escapeHtml(s.label)}</p>
        </div>
      `).join('')}
    </div>
  `;
}

export function emptyState(title, subtitle, actionBtn) {
  return `
    <div class="flex flex-col items-center justify-center py-16 px-6 text-center">
      <h2 class="text-lg font-bold mb-1">${escapeHtml(title)}</h2>
      <p class="text-tv-muted text-sm mb-6 max-w-xs">${escapeHtml(subtitle)}</p>
      ${actionBtn || ''}
    </div>
  `;
}

export function seasonPills(seasons, activeSeason, showId) {
  return `
    <div class="flex gap-2 overflow-x-auto pb-2 mb-3 -mx-1 px-1" role="tablist" aria-label="Seasons">
      ${seasons.filter(s => s.season_number > 0).map(s => `
        <button type="button" role="tab"
          data-action="pick-season" data-show="${showId}" data-season="${s.season_number}"
          class="season-pill ${s.season_number === activeSeason ? 'season-pill--active' : ''}"
          ${s.season_number === activeSeason ? 'aria-selected="true"' : ''}>
          S${s.season_number}
        </button>
      `).join('')}
    </div>
  `;
}

export function badgeLabel(key) {
  const labels = {
    first_show: 'First Show',
    first_movie: 'First Movie',
    first_rating: 'First Rating',
    binge_watcher: 'Binge Watcher',
    community_member: 'Community',
  };
  return labels[key] || key;
}

export function episodeRow({ showId, ep, watched }) {
  const epPath = `/show/${showId}/episode/${ep.season_number}/${ep.episode_number}`;
  const runtime = ep.runtime ? `${ep.runtime}m` : '';
  const airDate = ep.air_date || '';
  const meta = [runtime, airDate].filter(Boolean).join(' · ');
  const toggleLabel = watched ? `Mark ${ep.name} as unwatched` : `Mark ${ep.name} as watched`;

  return `
    <div class="flex items-center gap-3 py-3 border-b border-tv-border/50 last:border-0">
      <button type="button"
        data-action="toggle-ep"
        data-show="${showId}"
        data-s="${ep.season_number}"
        data-e="${ep.episode_number}"
        data-runtime="${ep.runtime || 45}"
        data-watched="${watched}"
        class="ep-toggle ${watched ? 'ep-toggle--watched' : 'ep-toggle--unwatched'}"
        aria-label="${escapeHtml(toggleLabel)}"
        aria-pressed="${watched}">
        ${watched ? '✓' : ep.episode_number}
      </button>
      <a href="#${epPath}" data-nav="${epPath}" class="flex-1 min-w-0 interactive py-1">
        <p class="text-sm font-semibold truncate">${escapeHtml(ep.name)}</p>
        ${meta ? `<p class="text-xs text-tv-muted">${escapeHtml(meta)}</p>` : ''}
      </a>
    </div>
  `;
}

// Legacy alias
export const subTabs = tvTabs;
