// Filtering, sorting, formatting and URL-state logic. Pure functions only: no DOM, no network.

export const VERDICTS = {
  'true-deal': { label: 'TRUE DEAL', cls: 'v-true', rank: 0, blurb: 'a real low' },
  'good-price': { label: 'GOOD PRICE', cls: 'v-good', rank: 1, blurb: 'a strong cut' },
  'routine-sale': { label: 'ROUTINE SALE', cls: 'v-routine', rank: 2, blurb: 'comes round each holiday' },
  'weak-deal': { label: 'WEAK DEAL', cls: 'v-weak', rank: 3, blurb: 'barely a cut' },
};

export const VERDICT_KEYS = ['true-deal', 'good-price', 'routine-sale', 'weak-deal'];

export const SORTS = [
  { key: 'verdict', label: 'Best verdict first' },
  { key: 'discount', label: 'Biggest % off' },
  { key: 'saving', label: 'Biggest $ saving' },
  { key: 'price', label: 'Lowest price' },
];

export const MIN_DISCOUNTS = [0, 20, 30, 40, 50, 60];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const discountOf = (deal) => Math.round((1 - deal.price / deal.was) * 100);

export const savingOf = (deal) => Math.round((deal.was - deal.price) * 100) / 100;

export function money(value) {
  const n = Number(value);
  return `$${n.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function timeLabel(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
}

export const DEFAULT_STATE = Object.freeze({
  q: '',
  cat: 'All',
  store: 'All',
  min: 0,
  verdict: 'all',
  sort: 'verdict',
});

export function categoriesOf(deals) {
  return [...new Set(deals.map((d) => d.category))].sort((a, b) => a.localeCompare(b));
}

export function storesOf(deals) {
  return [...new Set(deals.map((d) => d.store))].sort((a, b) => a.localeCompare(b));
}

export function countsByCategory(deals) {
  const counts = new Map();
  for (const deal of deals) counts.set(deal.category, (counts.get(deal.category) ?? 0) + 1);
  return counts;
}

// Reads the hash query ("?min=50&cat=TVs") into a state object, discarding anything unknown.
export function readState(search) {
  const params = new URLSearchParams(search ?? '');
  const state = { ...DEFAULT_STATE };
  const q = params.get('q');
  if (q) state.q = q.slice(0, 120);
  const cat = params.get('cat');
  if (cat) state.cat = cat;
  const store = params.get('store');
  if (store) state.store = store;
  const min = Number(params.get('min'));
  if (Number.isFinite(min) && MIN_DISCOUNTS.includes(min)) state.min = min;
  const verdict = params.get('verdict');
  if (verdict && verdict in VERDICTS) state.verdict = verdict;
  const sort = params.get('sort');
  if (sort && SORTS.some((s) => s.key === sort)) state.sort = sort;
  return state;
}

export function toQuery(state) {
  const params = new URLSearchParams();
  if (state.q.trim()) params.set('q', state.q.trim());
  if (state.cat !== 'All') params.set('cat', state.cat);
  if (state.store !== 'All') params.set('store', state.store);
  if (state.min > 0) params.set('min', String(state.min));
  if (state.verdict !== 'all') params.set('verdict', state.verdict);
  if (state.sort !== 'verdict') params.set('sort', state.sort);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function hasFilters(state) {
  return (
    state.q.trim() !== '' ||
    state.cat !== 'All' ||
    state.store !== 'All' ||
    state.min > 0 ||
    state.verdict !== 'all' ||
    state.sort !== 'verdict'
  );
}

export function applyFilters(deals, state) {
  const q = state.q.trim().toLowerCase();
  return deals.filter((deal) => {
    if (state.cat !== 'All' && deal.category !== state.cat) return false;
    if (state.store !== 'All' && deal.store !== state.store) return false;
    if (state.verdict !== 'all' && deal.verdict !== state.verdict) return false;
    if (state.min > 0 && discountOf(deal) < state.min) return false;
    if (q !== '') {
      const haystack = [
        deal.title,
        deal.store,
        deal.category,
        deal.verdictNote,
        deal.source,
        ...(deal.alsoAt ?? []).map((other) => other.store),
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export function sortDeals(deals, sort) {
  const list = deals.slice();
  const byDiscount = (a, b) => discountOf(b) - discountOf(a);
  const bySaving = (a, b) => savingOf(b) - savingOf(a);
  switch (sort) {
    case 'discount':
      return list.sort((a, b) => byDiscount(a, b) || bySaving(a, b));
    case 'saving':
      return list.sort((a, b) => bySaving(a, b) || byDiscount(a, b));
    case 'price':
      return list.sort((a, b) => a.price - b.price || byDiscount(a, b));
    default:
      return list.sort(
        (a, b) => VERDICTS[a.verdict].rank - VERDICTS[b.verdict].rank || byDiscount(a, b),
      );
  }
}

export function computeStats(deals) {
  const count = deals.length;
  const trueDeals = deals.filter((d) => d.verdict === 'true-deal').length;
  const avgDiscount = count === 0 ? 0 : Math.round(deals.reduce((sum, d) => sum + discountOf(d), 0) / count);
  let biggest = deals[0];
  for (const deal of deals) if (savingOf(deal) > savingOf(biggest)) biggest = deal;
  return { count, trueDeals, avgDiscount, biggest };
}
