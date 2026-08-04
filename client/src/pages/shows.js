import { api, imgSrc, imgCastSrc, escapeHtml } from '../api.js';
import {
  bottomNav, header, posterCard, progressBar, emptyState, tvTabs,
  listRow, episodeRow, continueWatchingCard, viewToggle, seasonPills,
} from '../components/ui.js';
import { navigate, refresh } from '../router.js';

function getShowsView() {
  return sessionStorage.getItem('shows-view') || 'poster';
}

export async function showsPage() {
  const [shows, upcoming] = await Promise.all([api.shows.list(), api.shows.upcoming()]);
  const watchlist = shows.filter(s => s.status === 'watching');
  const view = getShowsView();

  const continueShow = watchlist.find(s => s.progress?.percent > 0 && s.progress?.percent < 100)
    || watchlist[0];

  return `
    ${header('Shows', { action: `
      <div class="flex items-center gap-2">
        ${viewToggle(view)}
        <a href="#/discover" data-nav="/discover" class="btn-icon text-tv-yellow text-2xl leading-none" aria-label="Add show">+</a>
      </div>
    ` })}
    <main class="page-content">
      ${tvTabs([
        { id: 'watchlist', label: 'Watch List', path: '/shows' },
        { id: 'upcoming', label: 'Upcoming', path: '/shows/upcoming' },
      ], 'watchlist')}

      ${continueShow ? continueWatchingCard({
        href: `/show/${continueShow.tmdb_id}`,
        posterUrl: continueShow.poster_url,
        title: continueShow.title,
        subtitle: `S?E? · ${continueShow.progress?.watched || 0} of ${continueShow.progress?.total || '?'} episodes`,
        progress: continueShow.progress?.percent || 0,
      }) : ''}

      ${watchlist.length === 0 ? emptyState(
        'No shows yet',
        'Track your favorite series and never lose your place.',
        `<a href="#/discover" data-nav="/discover" class="btn-primary">Discover shows</a>`
      ) : view === 'list' ? `
        <div class="space-y-2">
          ${watchlist.map(show => listRow({
            href: `/show/${show.tmdb_id}`,
            posterUrl: show.poster_url,
            posterTitle: show.title,
            title: show.title,
            subtitle: `${show.progress?.watched || 0}/${show.progress?.total || '?'} episodes watched`,
            progress: show.progress?.percent || 0,
            showCheck: true,
            watched: show.progress?.percent === 100,
          })).join('')}
        </div>
      ` : `
        <ul class="grid grid-cols-3 gap-2.5 list-none p-0 m-0">
          ${watchlist.map(show => `
            <li>
              ${posterCard(show, { href: `/show/${show.tmdb_id}`, progress: show.progress?.percent })}
              <p class="text-xs mt-1.5 truncate font-semibold leading-tight">${escapeHtml(show.title)}</p>
            </li>
          `).join('')}
        </ul>
      `}
    </main>
    ${bottomNav()}
  `;
}

export async function showsUpcomingPage() {
  const upcoming = await api.shows.upcoming();

  return `
    ${header('Shows', { action: `<a href="#/discover" data-nav="/discover" class="btn-icon text-tv-yellow text-2xl leading-none" aria-label="Add show">+</a>` })}
    <main class="page-content">
      ${tvTabs([
        { id: 'watchlist', label: 'Watch List', path: '/shows' },
        { id: 'upcoming', label: 'Upcoming', path: '/shows/upcoming' },
      ], 'upcoming')}

      ${upcoming.length === 0 ? emptyState(
        'Nothing scheduled',
        'Add shows to your watch list to see upcoming episodes.'
      ) : `
        <div class="space-y-2">
          ${upcoming.map(show => listRow({
            href: `/show/${show.tmdb_id}`,
            posterUrl: show.poster_url,
            posterTitle: show.title,
            title: show.title,
            subtitle: `S${show.next_episode?.season}E${show.next_episode?.episode} · ${show.next_episode?.air_date || 'TBA'}`,
            progress: show.progress?.percent || 0,
          })).join('')}
        </div>
      `}
    </main>
    ${bottomNav()}
  `;
}

export async function showDetailPage(params) {
  const { id, season: seasonParam } = params;
  const show = await api.shows.get(id);
  const seasons = (show.seasons || []).filter(s => s.season_number > 0);
  const seasonNum = Number(seasonParam) || seasons[0]?.season_number || 1;

  let season = show.seasons?.find(s => s.season_number === seasonNum);
  if (!season?.episodes?.length) {
    season = await api.shows.season(id, seasonNum).catch(() => null);
  }

  const episodes = season?.episodes || [];
  const watchedSet = new Set(show.watched_set || []);
  const providers = show['watch/providers']?.results?.US?.flatrate || [];
  const year = show.first_air_date?.slice?.(0, 4) || show.first_air_date || '';

  return `
    <div>
      <div class="h-52 bg-cover bg-center relative" style="background-image: url('${escapeHtml(show.backdrop_url || show.poster_url || '')}')" role="img" aria-label="${escapeHtml(show.name)} backdrop">
        <div class="absolute inset-0 bg-gradient-to-t from-tv-bg via-tv-bg/40 to-tv-bg/20"></div>
        <button type="button" data-nav="/shows" class="absolute top-3 left-3 btn-icon bg-black/40 text-white text-xl" aria-label="Back to shows">‹</button>
      </div>
      <main class="px-4 -mt-20 relative z-10 pb-24">
        <div class="flex gap-3 items-end">
          <img src="${escapeHtml(imgSrc(show.poster_url, show.name))}" class="w-[100px] rounded-poster object-cover aspect-[2/3] shrink-0 shadow-lg border border-tv-border/30" alt="${escapeHtml(show.name)} poster" loading="lazy" width="100" height="150" />
          <div class="flex-1 pb-1">
            <h1 class="text-lg font-bold leading-tight">${escapeHtml(show.name)}</h1>
            <p class="text-xs text-tv-muted mt-1">${escapeHtml(String(year))} · ${show.number_of_seasons || seasons.length} seasons</p>
            ${show.tracked ? `
              <div class="mt-2">${progressBar(show.progress?.percent || 0, { label: `${show.name} progress` })}</div>
              <p class="text-[10px] text-tv-muted mt-1 uppercase tracking-wide">${show.progress?.watched}/${show.progress?.total} episodes</p>
            ` : `<button type="button" data-action="track-show" data-id="${id}" data-title="${escapeHtml(show.name)}" data-poster="${escapeHtml(show.poster_path || '')}" data-eps="${show.number_of_episodes || 0}" class="btn-primary mt-2 text-xs py-2">+ Track</button>`}
          </div>
        </div>

        <p class="text-sm text-tv-muted mt-4 leading-relaxed line-clamp-4">${escapeHtml(show.overview || '')}</p>

        ${providers.length ? `
          <div class="mt-4 flex gap-2 flex-wrap">
            ${providers.map(p => `<span class="chip chip-active text-[10px] py-1.5 min-h-0">${escapeHtml(p.provider_name)}</span>`).join('')}
          </div>
        ` : ''}

        ${seasons.length > 1 ? seasonPills(seasons, seasonNum, id) : `<h2 class="section-title mt-6">Season ${seasonNum}</h2>`}

        <div class="bg-tv-card rounded-poster px-3 mt-2">
          ${episodes.length ? episodes.map(ep => episodeRow({
            showId: id,
            ep,
            watched: watchedSet.has(`${ep.season_number}-${ep.episode_number}`),
          })).join('') : '<p class="text-sm text-tv-muted py-4 text-center">No episodes found</p>'}
        </div>

        ${show.credits?.cast?.length ? `
          <h2 class="section-title mt-6">Cast</h2>
          <ul class="flex gap-3 overflow-x-auto pb-2 list-none p-0 m-0">
            ${show.credits.cast.slice(0, 10).map(c => `
              <li class="shrink-0 w-[72px] text-center">
                <div class="w-14 h-14 mx-auto rounded-full bg-tv-card overflow-hidden mb-1 border border-tv-border">
                  ${c.profile_path
                    ? `<img src="${escapeHtml(imgCastSrc(c.profile_path))}" class="w-full h-full object-cover" alt="${escapeHtml(c.character)}" loading="lazy" width="56" height="56" />`
                    : `<div class="w-full h-full flex items-center justify-center text-xs text-tv-muted">?</div>`}
                </div>
                <p class="text-[10px] font-medium truncate">${escapeHtml(c.character)}</p>
              </li>
            `).join('')}
          </ul>
        ` : ''}
      </main>
    </div>
    ${bottomNav()}
  `;
}

export async function episodePage({ id, season, episode }) {
  const show = await api.shows.get(id);
  const seasonData = await api.shows.season(id, season);
  const ep = seasonData?.episodes?.find(e => e.episode_number == episode);
  const mediaId = `${id}-${season}-${episode}`;
  const watched = (show.watched_set || []).includes(`${season}-${episode}`);

  const [comments, rating, votes] = await Promise.all([
    watched ? api.social.comments('episode', mediaId) : Promise.resolve([]),
    watched ? api.social.getEpisodeRating(id, season, episode) : Promise.resolve({}),
    watched ? api.social.getCharacterVotes(id) : Promise.resolve({ votes: [] }),
  ]);

  return `
    ${header(ep?.name || `S${season}E${episode}`, { back: `/show/${id}?season=${season}`, backLabel: `Back to ${show.name}` })}
    <main class="page-content">
      <p class="text-xs font-bold uppercase tracking-wider text-tv-yellow mb-1">${escapeHtml(show.name)}</p>
      <p class="text-sm text-tv-muted mb-4">Season ${season} · Episode ${episode}</p>
      <p class="text-sm leading-relaxed mb-6">${escapeHtml(ep?.overview || 'No description available.')}</p>

      ${!watched ? `
        <div class="bg-tv-card rounded-poster p-5 text-center mb-6">
          <p class="text-sm mb-4">Mark watched to unlock ratings and community.</p>
          <button type="button" data-action="toggle-ep" data-show="${id}" data-s="${season}" data-e="${episode}" data-runtime="${ep?.runtime || 45}" data-watched="false" class="btn-primary">Mark watched</button>
        </div>
      ` : `
        <section class="bg-tv-card rounded-poster p-4 mb-6" aria-label="Rate episode">
          <p class="text-xs font-bold uppercase tracking-wider text-tv-muted mb-3">Rate episode</p>
          <div class="flex gap-0.5 mb-4" role="group" aria-label="Star rating">
            ${Array.from({ length: 10 }, (_, i) => `
              <button type="button" data-action="rate" data-val="${i + 1}"
                class="interactive text-2xl min-h-11 flex-1 ${i < (rating.rating || 0) ? 'text-tv-yellow' : 'text-tv-border'}"
                aria-label="Rate ${i + 1} out of 10">★</button>
            `).join('')}
          </div>
          <p class="text-xs font-bold uppercase tracking-wider text-tv-muted mb-2">Your reaction</p>
          <div class="flex gap-2 flex-wrap justify-center" role="group" aria-label="Emotion">
            ${['😍','😂','😢','😱','🤯','😡','🥲','💀'].map(e => `
              <button type="button" data-action="emotion" data-val="${e}"
                class="interactive text-2xl min-h-11 min-w-11 rounded-full ${rating.emotion === e ? 'bg-tv-yellow/20 ring-2 ring-tv-yellow' : 'bg-tv-surface'}"
                aria-label="Feeling ${e}">${e}</button>
            `).join('')}
          </div>
        </section>

        <h2 class="section-title">Community</h2>
        ${comments.length ? comments.map(c => `
          <article class="py-3 border-b border-tv-border/50">
            <header class="flex items-center gap-2 mb-1">
              <div class="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-xs font-bold text-black" style="background:${escapeHtml(c.avatar_color)}" aria-hidden="true">${escapeHtml(c.display_name.charAt(0))}</div>
              <span class="text-xs font-semibold">${escapeHtml(c.display_name)}</span>
            </header>
            <p class="text-sm">${escapeHtml(c.body)}</p>
          </article>
        `).join('') : '<p class="text-sm text-tv-muted mb-3 py-2">No comments yet. Start the conversation.</p>'}

        <form data-action="comment-form" class="flex gap-2 mt-4">
          <input type="hidden" name="media_type" value="episode" />
          <input type="hidden" name="media_id" value="${escapeHtml(mediaId)}" />
          <label for="comment-body" class="sr-only">Comment on this episode</label>
          <input id="comment-body" name="body" required placeholder="Share your thoughts…" class="search-bar flex-1 !rounded-full" />
          <button type="submit" class="btn-primary text-xs px-4 !min-h-11">Post</button>
        </form>

        ${votes.votes?.length ? `
          <h2 class="section-title mt-6">Top characters</h2>
          <ul class="list-none p-0 m-0">
            ${votes.votes.slice(0, 5).map(v => `
              <li class="flex justify-between items-center py-2.5 border-b border-tv-border/50 text-sm">
                <span class="font-medium">${escapeHtml(v.character_name)}</span>
                <span class="text-xs font-bold text-tv-yellow">${v.count}</span>
              </li>
            `).join('')}
          </ul>
        ` : ''}
      `}
    </main>
    ${bottomNav()}
  `;
}

export function setupShowActions() {
  return {
    'set-view': (el) => {
      sessionStorage.setItem('shows-view', el.dataset.view);
      refresh();
    },
    'pick-season': (el) => {
      navigate(`/show/${el.dataset.show}?season=${el.dataset.season}`);
    },
    'track-show': async (el) => {
      await api.shows.add({
        tmdb_id: Number(el.dataset.id),
        title: el.dataset.title,
        poster_path: el.dataset.poster,
        total_episodes: Number(el.dataset.eps),
      });
      navigate(`/show/${el.dataset.id}`);
    },
    'toggle-ep': async (el) => {
      const show = el.dataset.show;
      const data = {
        season_number: Number(el.dataset.s),
        episode_number: Number(el.dataset.e),
        runtime: Number(el.dataset.runtime),
      };
      if (el.dataset.watched === 'true') {
        await api.shows.unwatch(show, data);
      } else {
        await api.shows.watch(show, data);
      }
      refresh();
    },
    rate: async (el) => {
      const hash = window.location.hash;
      const match = hash.match(/\/show\/(\d+)\/episode\/(\d+)\/(\d+)/);
      if (!match) return;
      await api.social.rateEpisode({
        show_tmdb_id: Number(match[1]),
        season_number: Number(match[2]),
        episode_number: Number(match[3]),
        rating: Number(el.dataset.val),
      });
      refresh();
    },
    emotion: async (el) => {
      const hash = window.location.hash;
      const match = hash.match(/\/show\/(\d+)\/episode\/(\d+)\/(\d+)/);
      if (!match) return;
      await api.social.rateEpisode({
        show_tmdb_id: Number(match[1]),
        season_number: Number(match[2]),
        episode_number: Number(match[3]),
        emotion: el.dataset.val,
      });
      refresh();
    },
  };
}
