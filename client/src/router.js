const routes = {};
let params = {};
let appEl = null;
let onRenderCallback = null;

export function register(path, handler) {
  routes[path] = handler;
}

export function navigate(path, routeParams = {}) {
  params = routeParams;
  window.location.hash = path;
}

export function refresh() {
  if (appEl) return render(appEl).then(() => onRenderCallback?.());
  return Promise.resolve();
}

export function getParams() {
  return params;
}

function parseHash() {
  const hash = window.location.hash.slice(1) || '/shows';
  const [path, query] = hash.split('?');
  const queryParams = Object.fromEntries(new URLSearchParams(query || ''));

  for (const [pattern, handler] of Object.entries(routes)) {
    const patternParts = pattern.split('/');
    const pathParts = path.split('/');

    if (patternParts.length !== pathParts.length) continue;

    const routeParams = {};
    let match = true;

    for (let i = 0; i < patternParts.length; i++) {
      if (patternParts[i].startsWith(':')) {
        routeParams[patternParts[i].slice(1)] = pathParts[i];
      } else if (patternParts[i] !== pathParts[i]) {
        match = false;
        break;
      }
    }

    if (match) {
      params = { ...routeParams, ...queryParams };
      return handler;
    }
  }

  params = {};
  return routes['/shows'];
}

function showError(message) {
  appEl.innerHTML = `
    <main class="page-content flex flex-col items-center justify-center text-center">
      <p class="text-tv-red mb-2 font-medium">Something went wrong</p>
      <p class="text-tv-muted text-sm max-w-xs" id="error-message"></p>
      <button type="button" data-nav="/shows" class="btn-primary mt-6">Back to Shows</button>
    </main>
  `;
  appEl.querySelector('#error-message').textContent = message;
}

export async function render(app) {
  const handler = parseHash();
  if (!handler) {
    app.innerHTML = '<main class="page-content"><p class="text-center text-tv-muted">Page not found</p></main>';
    return;
  }

  app.innerHTML = '<main class="flex items-center justify-center flex-1" aria-busy="true"><div class="w-8 h-8 border-2 border-tv-yellow border-t-transparent rounded-full animate-spin" role="status"><span class="sr-only">Loading</span></div></main>';

  try {
    const html = await handler(params);
    app.innerHTML = html;
  } catch (err) {
    showError(err.message || 'An unexpected error occurred. Try again.');
  }
}

function handleClick(e) {
  const actionEl = e.target.closest('[data-action]');
  if (actionEl) {
    e.preventDefault();
    e.stopPropagation();
    const fn = window.__actions?.[actionEl.dataset.action];
    if (fn) fn(actionEl, e);
    return;
  }

  const navEl = e.target.closest('[data-nav]');
  if (navEl) {
    e.preventDefault();
    navigate(navEl.dataset.nav);
  }
}

export function setActions(actions) {
  window.__actions = actions;
}

export function getCurrentTab() {
  const hash = window.location.hash.slice(1) || '/shows';
  if (hash.startsWith('/movies')) return 'movies';
  if (hash.startsWith('/discover')) return 'discover';
  if (hash.startsWith('/profile')) return 'profile';
  return 'shows';
}

function handleSubmit(e) {
  const form = e.target.closest('form[data-action]');
  if (!form) return;
  e.preventDefault();
  const fn = window.__actions?.[form.dataset.action];
  if (fn) fn(form, e);
}

export function initRouter(app, onRender) {
  appEl = app;
  onRenderCallback = onRender;
  app.addEventListener('click', handleClick);
  app.addEventListener('submit', handleSubmit);
  window.addEventListener('hashchange', () => render(app).then(onRender));
  return render(app).then(onRender);
}
