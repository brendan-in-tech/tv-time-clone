import { initCapacitor } from './capacitor-init.js';
import { register, initRouter, setActions, refresh } from './router.js';
import { showsPage, showsUpcomingPage, showDetailPage, episodePage, setupShowActions } from './pages/shows.js';
import { moviesPage, moviesWatchedPage, moviesUpcomingPage, movieDetailPage, setupMovieActions } from './pages/movies.js';
import { discoverPage, setupDiscoverActions, setupDiscoverSearch } from './pages/discover.js';
import { profilePage, setupProfileActions } from './pages/profile.js';
import { api } from './api.js';

register('/shows', showsPage);
register('/shows/upcoming', showsUpcomingPage);
register('/show/:id', showDetailPage);
register('/show/:id/episode/:season/:episode', episodePage);

register('/movies', moviesPage);
register('/movies/watched', moviesWatchedPage);
register('/movies/upcoming', moviesUpcomingPage);
register('/movie/:id', movieDetailPage);

register('/discover', discoverPage);
register('/profile', profilePage);

const app = document.getElementById('app');

function onRender() {
  setActions({
    ...setupShowActions(),
    ...setupMovieActions(),
    ...setupDiscoverActions(),
    ...setupProfileActions(),
    'comment-form': async (form) => {
      const fd = new FormData(form);
      await api.social.postComment({
        media_type: fd.get('media_type'),
        media_id: fd.get('media_id'),
        body: fd.get('body'),
      });
      refresh();
    },
  });
  setupDiscoverSearch();
}

initCapacitor().then(() => {
  initRouter(app, onRender).then(() => {
    api.health().then(h => {
      if (h.provider === 'demo') {
        console.info('TV Time Clone running in demo mode. Set TVDB_API_KEY for live data.');
      } else {
        console.info(`TV Time Clone using ${h.provider} for metadata.`);
      }
    }).catch(() => {
      console.warn('API unreachable. Start the server: npm run dev:server');
    });
  });
});
