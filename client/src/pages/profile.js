import { api, formatTvTime, escapeHtml } from '../api.js';
import { bottomNav, header, posterCard, tvClock, statGrid, badgeLabel } from '../components/ui.js';
import { badgeIcons } from '../components/icons.js';
import { refresh } from '../router.js';

export async function profilePage() {
  const [profile, lists, notifications] = await Promise.all([
    api.profile(),
    api.lists.all(),
    api.notifications(),
  ]);

  const { user, stats, recent_shows } = profile;
  const unread = notifications.filter(n => !n.read).length;

  return `
    ${header('Profile', { action: unread ? `<span class="text-tv-yellow text-xs font-bold" aria-label="${unread} unread">${unread} NEW</span>` : '' })}
    <main class="page-content">
      <div class="flex items-center gap-3 mb-2">
        <div class="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold text-black shrink-0 ring-2 ring-tv-yellow" style="background:${escapeHtml(user.avatar_color)}" aria-hidden="true">
          ${escapeHtml(user.display_name.charAt(0))}
        </div>
        <div>
          <h2 class="text-lg font-bold">${escapeHtml(user.display_name)}</h2>
          <p class="text-sm text-tv-muted">@${escapeHtml(user.username)}</p>
        </div>
      </div>

      ${tvClock(stats.tv_time.hours, stats.tv_time.minutes)}

      ${statGrid([
        { value: stats.episodes_watched, label: 'Episodes' },
        { value: stats.movies_watched, label: 'Movies' },
        { value: formatTvTime(stats.movie_time.hours, stats.movie_time.minutes), label: 'Movie Time' },
        { value: stats.shows_tracked, label: 'Shows' },
      ])}

      <h2 class="section-title">Badges</h2>
      ${stats.badges.length ? `
        <ul class="flex gap-3 overflow-x-auto pb-2 mb-6 list-none p-0 m-0">
          ${stats.badges.map(b => `
            <li class="badge-circle">
              <span class="text-xl" aria-hidden="true">${badgeIcons[b.badge_key] || '🏅'}</span>
              <span class="text-[9px] font-semibold mt-1 text-center leading-tight px-1">${escapeHtml(badgeLabel(b.badge_key))}</span>
            </li>
          `).join('')}
        </ul>
      ` : '<p class="text-sm text-tv-muted mb-6">Earn badges by tracking and rating.</p>'}

      <h2 class="section-title">Lists</h2>
      ${lists.length ? lists.map(list => `
        <section class="mb-4 pb-3 border-b border-tv-border/50">
          <h3 class="font-bold text-sm">${escapeHtml(list.name)}</h3>
          <p class="text-xs text-tv-muted mb-2">${list.item_count} items</p>
          <ul class="flex gap-1.5 overflow-x-auto list-none p-0 m-0">
            ${list.items.map(i => {
              const href = i.media_type === 'movie' ? `/movie/${i.tmdb_id}` : `/show/${i.tmdb_id}`;
              return `
              <li class="shrink-0 w-12">
                <a href="#${href}" data-nav="${href}" class="block rounded-poster overflow-hidden aspect-[2/3]">
                  <img src="${escapeHtml(i.poster_url || '')}" alt="${escapeHtml(i.title)}" class="w-full h-full object-cover" loading="lazy" width="48" height="72" />
                </a>
              </li>`;
            }).join('')}
          </ul>
        </section>
      `).join('') : ''}

      <form data-action="create-list-form" class="flex gap-2 mb-8">
        <label for="list-name" class="sr-only">New list name</label>
        <input id="list-name" name="name" required placeholder="Create a list…" maxlength="80" class="search-bar flex-1 !rounded-full" />
        <button type="submit" class="btn-primary text-xs px-4">Create</button>
      </form>

      <h2 class="section-title">Recent</h2>
      <ul class="grid grid-cols-3 gap-2 list-none p-0 m-0 mb-6">
        ${recent_shows.map(show => `
          <li>
            ${posterCard(show, { href: `/show/${show.tmdb_id}`, progress: show.progress?.percent })}
            <p class="text-[10px] mt-1 truncate font-semibold">${escapeHtml(show.title)}</p>
          </li>
        `).join('')}
      </ul>

      <h2 class="section-title">Notifications</h2>
      <ul class="space-y-2 mb-6 list-none p-0 m-0">
        ${notifications.slice(0, 5).map(n => `
          <li class="rounded-poster p-3 ${!n.read ? 'bg-tv-yellow/10 ring-1 ring-tv-yellow/30' : 'bg-tv-card'}">
            <p class="text-sm font-semibold">${escapeHtml(n.title)}</p>
            <p class="text-xs text-tv-muted mt-0.5">${escapeHtml(n.body)}</p>
          </li>
        `).join('')}
      </ul>
    </main>
    ${bottomNav()}
  `;
}

export function setupProfileActions() {
  return {
    'create-list-form': async (_el, e) => {
      e.preventDefault();
      const name = new FormData(e.target).get('name')?.toString().trim();
      if (!name) return;
      await api.lists.create({ name });
      refresh();
    },
  };
}
