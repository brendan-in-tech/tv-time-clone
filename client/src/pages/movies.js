import { api, imgSrc, imgCastSrc, escapeHtml } from '../api.js';
import { bottomNav, header, posterCard, emptyState, tvTabs, listRow } from '../components/ui.js';
import { refresh } from '../router.js';

export async function moviesPage() {
  const movies = await api.movies.list();
  const watchlist = movies.filter(m => !m.watched);
  const watched = movies.filter(m => m.watched);

  return `
    ${header('Movies', { action: `<a href="#/discover?tab=movies" data-nav="/discover?tab=movies" class="btn-icon text-tv-yellow text-2xl leading-none" aria-label="Add movie">+</a>` })}
    <main class="page-content">
      ${tvTabs([
        { id: 'watchlist', label: 'Watch List', path: '/movies' },
        { id: 'watched', label: 'Watched', path: '/movies/watched' },
        { id: 'upcoming', label: 'Upcoming', path: '/movies/upcoming' },
      ], 'watchlist')}

      ${watchlist.length === 0 ? emptyState(
        'No movies yet',
        'Build your watch list and track what you have seen.',
        `<a href="#/discover?tab=movies" data-nav="/discover?tab=movies" class="btn-primary">Discover movies</a>`
      ) : `
        <ul class="grid grid-cols-3 gap-2.5 list-none p-0 m-0">
          ${watchlist.map(movie => `
            <li>
              ${posterCard({ ...movie, id: movie.tmdb_id }, { href: `/movie/${movie.tmdb_id}` })}
              <p class="text-xs mt-1.5 truncate font-medium">${escapeHtml(movie.title)}</p>
              ${movie.release_date ? `<p class="text-xs text-tv-muted">${escapeHtml(movie.release_date.slice(0, 4))}</p>` : ''}
            </li>
          `).join('')}
        </ul>
      `}

      ${watched.length > 0 ? `
        <h2 class="section-title mt-8 mb-3">Recently watched</h2>
        <ul class="grid grid-cols-3 gap-2.5 list-none p-0 m-0">
          ${watched.slice(0, 6).map(movie => `
            <li>
              ${posterCard({ ...movie, id: movie.tmdb_id }, { href: `/movie/${movie.tmdb_id}`, badge: '✓' })}
              <p class="text-xs mt-1.5 truncate font-medium">${escapeHtml(movie.title)}</p>
            </li>
          `).join('')}
        </ul>
      ` : ''}
    </main>
    ${bottomNav()}
  `;
}

export async function moviesWatchedPage() {
  const movies = await api.movies.list();
  const watched = movies.filter(m => m.watched);

  return `
    ${header('Watched', { back: '/movies', backLabel: 'Back to movies' })}
    <main class="page-content">
      ${tvTabs([
        { id: 'watchlist', label: 'Watch List', path: '/movies' },
        { id: 'watched', label: 'Watched', path: '/movies/watched' },
        { id: 'upcoming', label: 'Upcoming', path: '/movies/upcoming' },
      ], 'watched')}
      ${watched.length === 0 ? emptyState('No watched movies', 'Mark movies as watched to see them here.') : `
        <ul class="grid grid-cols-3 gap-2.5 list-none p-0 m-0">
          ${watched.map(movie => `
            <li>
              ${posterCard({ ...movie, id: movie.tmdb_id }, { href: `/movie/${movie.tmdb_id}` })}
              <p class="text-xs mt-1.5 truncate font-medium">${escapeHtml(movie.title)}</p>
            </li>
          `).join('')}
        </ul>
      `}
    </main>
    ${bottomNav()}
  `;
}

export async function moviesUpcomingPage() {
  const movies = await api.movies.list();
  const upcoming = movies.filter(m => m.release_date && new Date(m.release_date) > new Date());

  return `
    ${header('Movies', { action: `<a href="#/discover?tab=movies" data-nav="/discover?tab=movies" class="btn-icon text-tv-yellow text-2xl leading-none" aria-label="Add movie">+</a>` })}
    <main class="page-content">
      ${tvTabs([
        { id: 'watchlist', label: 'Watch List', path: '/movies' },
        { id: 'watched', label: 'Watched', path: '/movies/watched' },
        { id: 'upcoming', label: 'Upcoming', path: '/movies/upcoming' },
      ], 'upcoming')}
      ${upcoming.length === 0 ? emptyState('No upcoming releases', 'Add unreleased movies to track their release dates.') : `
        <div class="space-y-2">
          ${upcoming.map(movie => listRow({
            href: `/movie/${movie.tmdb_id}`,
            posterUrl: movie.poster_url,
            posterTitle: movie.title,
            title: movie.title,
            subtitle: `Releases ${movie.release_date}`,
          })).join('')}
        </div>
      `}
    </main>
    ${bottomNav()}
  `;
}

export async function movieDetailPage({ id }) {
  const movie = await api.movies.get(id);
  const providers = movie['watch/providers']?.results?.US;
  const flatrate = providers?.flatrate || [];
  const rent = providers?.rent || [];
  const year = movie.release_date?.slice?.(0, 4) || '';

  return `
    <div>
      <div class="h-52 bg-cover bg-center relative" style="background-image: url('${escapeHtml(movie.backdrop_url || movie.poster_url || '')}')" role="img" aria-label="${escapeHtml(movie.title)} backdrop">
        <div class="absolute inset-0 bg-gradient-to-t from-tv-bg via-tv-bg/40 to-tv-bg/20"></div>
        <button type="button" data-nav="/movies" class="absolute top-3 left-3 btn-icon bg-black/40 text-white text-xl" aria-label="Back to movies">‹</button>
      </div>
      <main class="px-4 -mt-20 relative z-10 pb-24">
        <div class="flex gap-3 items-end">
          <img src="${escapeHtml(imgSrc(movie.poster_url, movie.title))}" class="w-[100px] rounded-poster object-cover aspect-[2/3] shrink-0 shadow-lg border border-tv-border/30" alt="${escapeHtml(movie.title)} poster" loading="lazy" width="100" height="150" />
          <div class="flex-1 pb-1">
            <h1 class="text-lg font-bold leading-tight">${escapeHtml(movie.title)}</h1>
            <p class="text-xs text-tv-muted mt-1">${escapeHtml(year)} · ${movie.runtime ? movie.runtime + 'm' : ''}</p>
            <div class="flex gap-2 mt-2 flex-wrap">
              ${!movie.tracked ? `<button type="button" data-action="track-movie" data-id="${id}" data-title="${escapeHtml(movie.title)}" data-poster="${escapeHtml(movie.poster_path || '')}" data-runtime="${movie.runtime || 0}" data-date="${escapeHtml(movie.release_date || '')}" class="btn-primary text-xs py-2">+ Track</button>` : ''}
              ${movie.tracked && !movie.watched ? `<button type="button" data-action="watch-movie" data-id="${id}" class="btn-primary text-xs py-2">Mark watched</button>` : ''}
              ${movie.watched ? `<span class="chip chip-active text-[10px] py-1.5 min-h-0">✓ Watched</span>` : ''}
            </div>
          </div>
        </div>

        <p class="text-sm text-tv-muted mt-4 leading-relaxed">${escapeHtml(movie.overview || '')}</p>

        ${(flatrate.length || rent.length) ? `
          <div class="mt-4 flex gap-2 flex-wrap">
            ${[...flatrate, ...rent].map(p => `<span class="chip chip-active text-[10px] py-1.5 min-h-0">${escapeHtml(p.provider_name)}</span>`).join('')}
          </div>
        ` : ''}

        ${movie.watched ? `
          <section class="bg-tv-card rounded-poster p-4 mt-6" aria-label="Rate movie">
            <p class="text-xs font-bold uppercase tracking-wider text-tv-muted mb-3">Rate movie</p>
            <div class="flex gap-1" role="group" aria-label="Star rating">
              ${Array.from({ length: 10 }, (_, i) => `
                <button type="button" data-action="rate-movie" data-id="${id}" data-val="${i + 1}"
                  class="interactive text-xl min-h-11 min-w-8 text-tv-border hover:text-tv-yellow"
                  aria-label="Rate ${i + 1} out of 10">★</button>
              `).join('')}
            </div>
            <p class="text-xs font-medium text-tv-muted mb-2 mt-3">How did it make you feel?</p>
            <div class="flex gap-2 flex-wrap" role="group" aria-label="Emotion">
              ${['😍','😂','😢','😱','🤯','😡','🥲','💀'].map(e => `
                <button type="button" data-action="emotion-movie" data-id="${id}" data-val="${e}"
                  class="interactive text-2xl min-h-11 min-w-11 rounded-lg" aria-label="Feeling ${e}">${e}</button>
              `).join('')}
            </div>
          </section>
        ` : ''}

        ${movie.credits?.cast?.length ? `
          <h2 class="section-title mt-6 mb-3">Cast</h2>
          <ul class="flex gap-3 overflow-x-auto pb-2 list-none p-0 m-0">
            ${movie.credits.cast.slice(0, 8).map(c => `
              <li class="shrink-0 w-20 text-center">
                <div class="w-16 h-16 mx-auto rounded-full bg-tv-surface overflow-hidden mb-1">
                  ${c.profile_path
                    ? `<img src="${escapeHtml(imgCastSrc(c.profile_path))}" class="w-full h-full object-cover" alt="${escapeHtml(c.character)}" loading="lazy" width="64" height="64" />`
                    : `<div class="w-full h-full flex items-center justify-center text-xs text-tv-muted" aria-hidden="true">?</div>`}
                </div>
                <p class="text-xs font-medium truncate">${escapeHtml(c.character)}</p>
              </li>
            `).join('')}
          </ul>
        ` : ''}
      </main>
    </div>
    ${bottomNav()}
  `;
}

export function setupMovieActions() {
  return {
    'track-movie': async (el) => {
      await api.movies.add({
        tmdb_id: Number(el.dataset.id),
        title: el.dataset.title,
        poster_path: el.dataset.poster,
        runtime: Number(el.dataset.runtime),
        release_date: el.dataset.date || null,
      });
      refresh();
    },
    'watch-movie': async (el) => {
      await api.movies.watch(el.dataset.id);
      refresh();
    },
    'rate-movie': async (el) => {
      await api.social.rateMovie({ movie_tmdb_id: Number(el.dataset.id), rating: Number(el.dataset.val) });
    },
    'emotion-movie': async (el) => {
      await api.social.rateMovie({ movie_tmdb_id: Number(el.dataset.id), emotion: el.dataset.val });
    },
  };
}
