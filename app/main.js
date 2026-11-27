// Boot and routing for Emberline: hash routes (#/ and #/deal/<id>), the filter wiring, and the
// one place that touches the DOM. Rendering is delegated to views.js; the filtering maths lives in filters.js.

import { deals } from './deals.js';
import { site } from './meta.js';
import { cardGrid, dealView, esc, home, resultLine } from './views.js';
import { applyFilters, hasFilters, readState, sortDeals, toQuery } from './filters.js';

const app = document.getElementById('app');

let state = readState('');

function parseRoute() {
  const hash = location.hash.replace(/^#/, '');
  const [path, search] = hash.split('?');
  const match = path.match(/^\/deal\/([^/]+)$/);
  if (match) return { name: 'deal', id: decodeURIComponent(match[1]), search: search ?? '' };
  return { name: 'home', search: search ?? '' };
}

function setDocumentTitle(route) {
  if (route.name === 'deal') {
    const found = deals.find((d) => d.id === route.id);
    document.title = found ? `${found.title} · ${site.name}` : `Deal not found · ${site.name}`;
  } else {
    document.title = `${site.name} — ${site.tagline}`;
  }
}

function writeState(next, { replace = false } = {}) {
  state = next;
  const target = `#/${toQuery(state)}`;
  if (replace) history.replaceState(null, '', target);
  else if (location.hash !== target) history.replaceState(null, '', target);
}

function refreshResults() {
  const results = document.getElementById('results');
  if (!results) return;
  const shown = sortDeals(applyFilters(deals, state), state.sort);
  results.innerHTML = resultLine(shown.length, state) + cardGrid(shown);
  const reset = document.getElementById('reset');
  if (reset) {
    reset.addEventListener('click', () => {
      state = { q: '', cat: 'All', store: 'All', min: 0, verdict: 'all', sort: 'verdict' };
      writeState(state, { replace: true });
      renderHome(true);
    });
  }
  syncChips();
}

function syncChips() {
  for (const chip of app.querySelectorAll('.chip[data-cat]')) {
    const active = chip.dataset.cat === state.cat;
    chip.classList.toggle('active', active);
    chip.setAttribute('aria-pressed', String(active));
  }
}

function bindControls() {
  const search = document.getElementById('search');
  if (search) {
    search.addEventListener('input', () => {
      state = { ...state, q: search.value };
      writeState(state, { replace: true });
      refreshResults();
    });
  }

  for (const [id, key] of [
    ['store', 'store'],
    ['min', 'min'],
    ['verdict', 'verdict'],
    ['sort', 'sort'],
  ]) {
    const el = document.getElementById(id);
    if (!el) continue;
    el.addEventListener('change', () => {
      const value = key === 'min' ? Number(el.value) : el.value;
      state = { ...state, [key]: value };
      writeState(state, { replace: true });
      refreshResults();
    });
  }

  for (const chip of app.querySelectorAll('.chip[data-cat]')) {
    chip.addEventListener('click', () => {
      state = { ...state, cat: chip.dataset.cat };
      writeState(state, { replace: true });
      syncChips();
      refreshResults();
    });
  }
}

function renderHome({ replace = false } = {}) {
  app.innerHTML = home(state);
  bindControls();
  if (replace) writeState(state, { replace: true });
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function render() {
  window.__shotReady = false;
  const route = parseRoute();
  setDocumentTitle(route);

  if (route.name === 'deal') {
    const found = deals.find((d) => d.id === route.id) ?? null;
    app.innerHTML = dealView(found);
    window.scrollTo(0, 0);
    window.__shotReady = true;
    return;
  }

  const incoming = readState(route.search);
  const changed =
    !hasFilters(state) ||
    toQuery(incoming) !== toQuery(state) ||
    !document.getElementById('search');
  state = incoming;
  if (changed) renderHome({ replace: true });
  else {
    syncChips();
    refreshResults();
  }
}

window.addEventListener('hashchange', render);

// The cover screenshot and the filtered screenshot both need a deterministic first paint.
render();
