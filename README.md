# Emberline — Black Friday 2026 deal ledger

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/ayoobekerja8-sys/black-friday-deal-finder-01/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/ayoobekerja8-sys/black-friday-deal-finder-01/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

Emberline is a hand-checked ledger of 44 Black Friday 2026 deals across 13 categories and 10 stores. Every price was read on Friday 27 November 2026; each deal names the page its price came from and the exact UTC time it was checked, and carries a verdict — TRUE DEAL, GOOD PRICE, ROUTINE SALE or WEAK DEAL — with the evidence behind it.

## What is in the site

- **Home** — a stats bar (44 deals, 9 true deals, 41% average discount, biggest saving $1,502), full-text search, category chips, store / minimum-discount / verdict dropdowns and a sort control (best verdict, biggest % off, biggest $ saving, lowest price). Every control filters the ledger and the result count updates.
- **Deal detail** — `#/deal/<id>` with the full facts for one deal: both prices, computed discount and saving, verdict and its evidence note, promo code, cross-store comparison, check time and the source the price was read from.
- **Phone layout** — single column at 390px with a sticky search/filter bar, readable type and no horizontal overflow.
- **Offline** — no framework, no webfont, no CDN, no external request at run time. Everything is a file in `app/` or a `data:` URI; only the outbound store links point at retailers.

## Source layout

| File | Job |
|------|-----|
| `app/index.html` | document shell and the pre-render header/hero |
| `app/style.css` | the whole look: dark festive theme, cards, sticky phone bar |
| `app/main.js` | boot, hash routing, control wiring, DOM updates |
| `app/views.js` | HTML templates for the home view, cards and detail view |
| `app/filters.js` | pure filtering, sorting, formatting and URL-state helpers |
| `app/deals.js` | the 44 verified deals (unchanged since Phase 1) |
| `app/meta.js` | site name, tagline and the checked day |

## Run it

```sh
node serve.ts                       # http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `app/` and `screenshots/` into `out/` and writes `out/dossier.json` using `vendor/makefun-frontend.ts`.

## Screenshots

`screenshots/` holds four renders of this site: desktop home, desktop with the 50%-off filter applied, a desktop deal-detail page, and the phone home. `shots.json` records the route and viewport of each.

## Deals

Prices, stores, links and check times live in `app/deals.js` and were verified on 27 November 2026; the verification log is in `deal-notes.md`. Prices can change at any time — the site says so in its footer, and every card links to the store page.

## License

MIT — see `LICENSE`.
