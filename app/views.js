// HTML templates for Emberline. Every value from the deal data is escaped before it reaches the page.

import { deals } from './deals.js';
import { site } from './meta.js';
import {
  VERDICTS,
  VERDICT_KEYS,
  MIN_DISCOUNTS,
  SORTS,
  discountOf,
  savingOf,
  money,
  timeLabel,
  categoriesOf,
  storesOf,
  countsByCategory,
  computeStats,
  applyFilters,
  sortDeals,
} from './filters.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value).replace(/[&<>"']/g, (ch) => ESCAPES[ch]);

const VERDICT_ORDER = VERDICT_KEYS;

function verdictBadge(deal) {
  const meta = VERDICTS[deal.verdict];
  return `<span class="verdict ${meta.cls}">${esc(meta.label)}</span>`;
}

function codeLine(deal) {
  if (!deal.code) return '';
  return `<p class="code-line">Promo code <code>${esc(deal.code)}</code></p>`;
}

function alsoAtLine(deal) {
  const others = deal.alsoAt ?? [];
  if (others.length === 0) return '';
  const parts = others.map(
    (other) =>
      `<a href="${esc(other.url)}" rel="noopener noreferrer">${esc(other.store)} ${esc(money(other.price))}</a>`,
  );
  return `<p class="also-at"><span>Also at</span> ${parts.join('<span class="dot">·</span>')}</p>`;
}

export function card(deal) {
  const pct = discountOf(deal);
  return `<article class="card" data-id="${esc(deal.id)}">
  <div class="card-top">
    <span class="store">${esc(deal.store)}</span>
    <span class="cat">${esc(deal.category)}</span>
  </div>
  <h3 class="card-title"><a href="#/deal/${encodeURIComponent(deal.id)}">${esc(deal.title)}</a></h3>
  <div class="price-row">
    <span class="price">${esc(money(deal.price))}</span>
    <s class="was">${esc(money(deal.was))}</s>
    <span class="pct">-${pct}%</span>
  </div>
  <p class="saving">You save ${esc(money(savingOf(deal)))}</p>
  <div class="verdict-line">${verdictBadge(deal)}<span class="verdict-note">${esc(deal.verdictNote)}</span></div>
  ${codeLine(deal)}
  ${alsoAtLine(deal)}
  <div class="card-foot">
    <span class="checked">Checked ${esc(timeLabel(deal.checked))}<br><span class="src">${esc(deal.source)}</span></span>
    <a class="shop" href="${esc(deal.url)}" rel="noopener noreferrer">View at ${esc(deal.store)}</a>
  </div>
</article>`;
}

export function statsBar(allDeals) {
  const stats = computeStats(allDeals);
  const biggest = stats.biggest;
  return `<section class="stats" aria-label="Ledger summary">
  <div class="stat"><span class="stat-num">${stats.count}</span><span class="stat-label">deals checked</span></div>
  <div class="stat"><span class="stat-num">${stats.trueDeals}</span><span class="stat-label">true deals</span></div>
  <div class="stat"><span class="stat-num">${stats.avgDiscount}%</span><span class="stat-label">average discount</span></div>
  <div class="stat stat-wide"><span class="stat-num">${esc(money(savingOf(biggest)))}</span><span class="stat-label">biggest saving · ${esc(biggest.title)}</span></div>
</section>`;
}

function chip(category, count, state) {
  const active = state.cat === category ? ' active' : '';
  return `<button type="button" class="chip${active}" data-cat="${esc(category)}" aria-pressed="${state.cat === category}">${esc(category)} <span class="chip-count">${count}</span></button>`;
}

export function filterBar(state) {
  const categories = categoriesOf(deals);
  const catCounts = countsByCategory(deals);
  const stores = storesOf(deals);
  const totalChip = `<button type="button" class="chip${state.cat === 'All' ? ' active' : ''}" data-cat="All" aria-pressed="${state.cat === 'All'}">All <span class="chip-count">${deals.length}</span></button>`;

  return `<section class="controls" aria-label="Search and filters">
  <div class="search-row">
    <label class="search">
      <span class="sr">Search deals</span>
      <input id="search" type="search" inputmode="search" autocomplete="off" placeholder="Search product, store or note…" value="${esc(state.q)}">
    </label>
    <label class="select">
      <span class="sr">Store</span>
      <select id="store">
        <option value="All">All stores</option>
        ${stores.map((s) => `<option value="${esc(s)}"${state.store === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}
      </select>
    </label>
    <label class="select">
      <span class="sr">Minimum discount</span>
      <select id="min">
        ${MIN_DISCOUNTS.map((m) => `<option value="${m}"${state.min === m ? ' selected' : ''}>${m === 0 ? 'Any discount' : `At least ${m}% off`}</option>`).join('')}
      </select>
    </label>
    <label class="select">
      <span class="sr">Verdict</span>
      <select id="verdict">
        <option value="all"${state.verdict === 'all' ? ' selected' : ''}>All verdicts</option>
        ${VERDICT_ORDER.map((key) => `<option value="${key}"${state.verdict === key ? ' selected' : ''}>${esc(VERDICTS[key].label)}</option>`).join('')}
      </select>
    </label>
    <label class="select">
      <span class="sr">Sort</span>
      <select id="sort">
        ${SORTS.map((s) => `<option value="${s.key}"${state.sort === s.key ? ' selected' : ''}>${esc(s.label)}</option>`).join('')}
      </select>
    </label>
  </div>
  <div class="chips" role="group" aria-label="Category">
    ${totalChip}
    ${categories.map((c) => chip(c, catCounts.get(c) ?? 0, state)).join('')}
  </div>
</section>`;
}

export function resultLine(shown, state) {
  const bits = [];
  if (state.cat !== 'All') bits.push(`in ${state.cat}`);
  if (state.store !== 'All') bits.push(`at ${state.store}`);
  if (state.min > 0) bits.push(`at least ${state.min}% off`);
  if (state.verdict !== 'all') bits.push(`verdict ${VERDICTS[state.verdict].label.toLowerCase()}`);
  if (state.q.trim()) bits.push(`matching “${state.q.trim()}”`);
  const suffix = bits.length ? ` ${bits.join(', ')}` : '';
  return `<p class="result-line" role="status" aria-live="polite"><strong>${shown}</strong> of ${deals.length} deals${esc(suffix)}</p>`;
}

export function cardGrid(list) {
  if (list.length === 0) {
    return `<div class="empty"><h3>No deal matches those filters</h3><p>Loosen the search or pick “All” to see the full ledger.</p><button type="button" class="reset" id="reset">Clear filters</button></div>`;
  }
  return `<div class="grid">${list.map(card).join('')}</div>`;
}

export function header(active) {
  return `<header class="site-head">
  <a class="brand" href="#/"><span class="mark" aria-hidden="true"></span><span class="brand-name">${esc(site.name)}</span></a>
  <span class="head-tag">${esc(site.tagline)}</span>
  <span class="head-day">${esc(site.checkedDay)}</span>
</header>`;
}

export function footer() {
  return `<footer class="site-foot">
  <div class="foot-grid">
    <div>
      <h4>How this ledger is made</h4>
      <p>Every price on ${esc(site.name)} was read on <strong>${esc(site.checkedDay)}</strong>, after the Black Friday sales opened. Each deal names the page its price came from and the exact time it was checked. Percentages and savings are worked out from the sale price and the usual price, never copied from a store's own badge.</p>
    </div>
    <div>
      <h4>Reading the verdicts</h4>
      <ul class="verdict-key">
        <li><span class="verdict v-true">TRUE DEAL</span> the source names it a record low</li>
        <li><span class="verdict v-good">GOOD PRICE</span> a steep cut on something that rarely drops</li>
        <li><span class="verdict v-routine">ROUTINE SALE</span> the same price comes round each holiday</li>
        <li><span class="verdict v-weak">WEAK DEAL</span> a thin cut or an inflated usual price</li>
      </ul>
    </div>
  </div>
  <p class="foot-note">Prices change without notice: check the store page before you buy. Store links open the retailer's own site. No affiliate tags, no tracking, nothing loaded from another server.</p>
</footer>`;
}

export function home(state) {
  const shown = sortDeals(applyFilters(deals, state), state.sort);
  return `${header('home')}
<main id="main">
  <section class="intro">
    <div class="hero">
      <p class="eyebrow">Black Friday · ${esc(site.checkedDay)}</p>
      <h1>Find the cuts that are <em>actually</em> worth it.</h1>
      <p class="lede">${esc(site.blurb)}</p>
    </div>
    ${statsBar(deals)}
  </section>
  ${filterBar(state)}
  <div id="results">${resultLine(shown.length, state)}${cardGrid(shown)}</div>
</main>
${footer()}`;
}

export function dealView(deal) {
  if (!deal) {
    return `${header('deal')}
<main id="main">
  <section class="missing">
    <h1>That deal is not in the ledger</h1>
    <p>The link may be out of date. <a href="#/">Back to all ${deals.length} deals</a>.</p>
  </section>
</main>
${footer()}`;
  }
  const pct = discountOf(deal);
  const related = deals
    .filter((other) => other.id !== deal.id && other.category === deal.category)
    .slice(0, 3);
  return `${header('deal')}
<main id="main">
  <p class="back"><a href="#/">← All deals</a></p>
  <article class="detail">
    <div class="detail-head">
      <div>
        <span class="store">${esc(deal.store)}</span>
        <span class="cat">${esc(deal.category)}</span>
        <h1>${esc(deal.title)}</h1>
      </div>
      ${verdictBadge(deal)}
    </div>
    <div class="detail-price">
      <span class="price">${esc(money(deal.price))}</span>
      <s class="was">${esc(money(deal.was))}</s>
      <span class="pct">-${pct}%</span>
      <span class="saving">save ${esc(money(savingOf(deal)))}</span>
    </div>
    <p class="verdict-why"><strong>${esc(VERDICTS[deal.verdict].label)}</strong> — ${esc(deal.verdictNote)}</p>
    ${codeLine(deal)}
    ${alsoAtLine(deal)}
    <dl class="facts">
      <dt>Store</dt><dd>${esc(deal.store)}</dd>
      <dt>Category</dt><dd>${esc(deal.category)}</dd>
      <dt>Sale price</dt><dd>${esc(money(deal.price))}</dd>
      <dt>Usual price</dt><dd>${esc(money(deal.was))}</dd>
      <dt>Discount</dt><dd>${pct}% (${esc(money(savingOf(deal)))} saved)</dd>
      <dt>Verdict</dt><dd>${verdictBadge(deal)} <span class="why-inline">${esc(VERDICTS[deal.verdict].blurb)}</span></dd>
      <dt>Checked</dt><dd>${esc(timeLabel(deal.checked))}</dd>
      <dt>Price read from</dt><dd>${esc(deal.source)}</dd>
    </dl>
    <a class="cta" href="${esc(deal.url)}" rel="noopener noreferrer">View at ${esc(deal.store)} →</a>
    <p class="fine">The price above was checked at the time shown and can change at any moment. Confirm it on ${esc(deal.store)}'s page before buying.</p>
  </article>
  ${
    related.length
      ? `<section class="related"><h2>More in ${esc(deal.category)}</h2><div class="grid">${related.map(card).join('')}</div></section>`
      : ''
  }
</main>
${footer()}`;
}
