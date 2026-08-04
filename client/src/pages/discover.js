import { api, escapeHtml } from '../api.js';
import { bottomNav, header, posterCard } from '../components/ui.js';
import { refresh } from '../router.js';

function renderDiscoverGrid(items) {
  return items.map(item => {
    const title = item.title || item.name;
    const href = `/show/${item.id}`;
    return `
      <li>
        ${posterCard({ ...item, title }, { href })}
        <p class="text-xs mt-1 truncate">${escapeHtml(title)}</p>
      </li>
    `;
  }).join('');
}

export async function discoverPage() {
  const [trendingShows, trendingMovies, recommendations, genres] = await Promise.all([
    api.discover.trending('tv'),
    api.discover.trending('movie'),
    api.discover.recommendations(),
    api.discover.genres('tv'),
  ]);

  return `
    ${header('Discover')}
    <main class="page-content">
      <div class="relative mb-6">
        <label for="search-input" class="sr-only">Search shows and movies</label>
        <input id="search-input" type="search" placeholder="Search shows, movies…"
          autocomplete="off"
          class="search-bar" />
      </div>
      <div id="search-results" class="hidden mb-6" aria-live="polite"></div>

      <h2 class="section-title mb-3">Top shows for you</h2>
      <ul class="flex gap-3 overflow-x-auto pb-2 mb-6 -mx-1 px-1 list-none p-0 m-0">
        ${recommendations.map(item => `
          <li class="shrink-0 w-28">
            ${posterCard(item, { href: `/show/${item.id}` })}
            <p class="text-xs mt-1 truncate">${escapeHtml(item.title || item.name)}</p>
          </li>
        `).join('')}
      </ul>

      <h2 class="section-title mb-3">Trending shows</h2>
      <ul class="flex gap-3 overflow-x-auto pb-2 mb-6 -mx-1 px-1 list-none p-0 m-0">
        ${trendingShows.map(item => `
          <li class="shrink-0 w-28">
            ${posterCard({ ...item, title: item.name || item.title }, { href: `/show/${item.id}` })}
            <p class="text-xs mt-1 truncate">${escapeHtml(item.name || item.title)}</p>
          </li>
        `).join('')}
      </ul>

      <h2 class="section-title mb-3">Trending movies</h2>
      <ul class="flex gap-3 overflow-x-auto pb-2 mb-6 -mx-1 px-1 list-none p-0 m-0">
        ${trendingMovies.map(item => `
          <li class="shrink-0 w-28">
            ${posterCard(item, { href: `/movie/${item.id}` })}
            <p class="text-xs mt-1 truncate">${escapeHtml(item.title)}</p>
          </li>
        `).join('')}
      </ul>

      <h2 class="section-title mb-3">Discover more</h2>
      <div class="flex gap-2 flex-wrap mb-4" role="group" aria-label="Filter by genre">
        ${genres.slice(0, 8).map(g => `
          <button type="button" data-action="filter-genre" data-id="${g.id}" class="chip">${escapeHtml(g.name)}</button>
        `).join('')}
      </div>
      <div class="flex gap-2 mb-4" role="group" aria-label="Filter by status">
        <button type="button" data-action="filter-status" data-status="" class="chip chip-active">All</button>
        <button type="button" data-action="filter-status" data-status="ongoing" class="chip">Ongoing</button>
        <button type="button" data-action="filter-status" data-status="ended" class="chip">Ended</button>
      </div>
      <ul id="discover-grid" class="grid grid-cols-3 gap-3 list-none p-0 m-0">
        ${renderDiscoverGrid(trendingShows.map(item => ({ ...item, title: item.name || item.title })))}
      </ul>
    </main>
    ${bottomNav()}
  `;
}

function updateDiscoverGrid(results) {
  const grid = document.getElementById('discover-grid');
  if (grid) grid.innerHTML = renderDiscoverGrid(results);
}

export function setupDiscoverActions() {
  return {
    'filter-genre': async (el) => {
      const results = await api.discover.shows({ genre: el.dataset.id });
      updateDiscoverGrid(results.map(item => ({ ...item, title: item.title || item.name })));
    },
    'filter-status': async (el) => {
      document.querySelectorAll('[data-action="filter-status"]').forEach(b => {
        b.classList.remove('chip-active');
        b.setAttribute('aria-pressed', 'false');
      });
      el.classList.add('chip-active');
      el.setAttribute('aria-pressed', 'true');
      const results = await api.discover.shows({ status: el.dataset.status });
      updateDiscoverGrid(results.map(item => ({ ...item, title: item.title || item.name })));
    },
  };
}

export function setupDiscoverSearch() {
  const input = document.getElementById('search-input');
  const resultsEl = document.getElementById('search-results');
  if (!input || !resultsEl) return;

  let timeout;
  input.addEventListener('input', () => {
    clearTimeout(timeout);
    timeout = setTimeout(async () => {
      const q = input.value.trim();
      if (q.length < 2) {
        resultsEl.classList.add('hidden');
        resultsEl.innerHTML = '';
        return;
      }
      const results = await api.discover.search(q);
      resultsEl.classList.remove('hidden');
      resultsEl.innerHTML = `
        <h3 class="text-sm font-medium text-tv-muted mb-2">Results for “${escapeHtml(q)}”</h3>
        <ul class="space-y-2 list-none p-0 m-0">
          ${results.length ? results.map(r => {
            const path = `/${r.media_type === 'movie' ? 'movie' : 'show'}/${r.id}`;
            const title = r.title || r.name;
            const meta = `${r.media_type}${r.first_air_date || r.release_date ? ' · ' + (r.first_air_date || r.release_date).slice(0, 4) : ''}`;
            return `
              <li>
                <a href="#${path}" data-nav="${path}" class="list-row">
                  <img src="${escapeHtml(r.poster_url || '')}" class="w-10 h-14 rounded object-cover shrink-0" alt="" loading="lazy" width="40" height="56" />
                  <div>
                    <p class="text-sm font-medium">${escapeHtml(title)}</p>
                    <p class="text-xs text-tv-muted capitalize">${escapeHtml(meta)}</p>
                  </div>
                </a>
              </li>
            `;
          }).join('') : '<li><p class="text-sm text-tv-muted">No results found</p></li>'}
        </ul>
      `;
    }, 300);
  });
}
