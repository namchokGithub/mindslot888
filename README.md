# MindsLot888

MindsLot888 is a free, local-first educational web application that explains how online gambling works through reproducible experiments with virtual credits. It is not a gambling platform and never handles real money, accounts, deposits, or tracking.

## Features

The app has two sites. The play site at `/` copies the look and the keep-playing mechanics of an online casino, with virtual credits and a permanent notice. MindsLot Lab at `/lab` explains how those mechanics and odds work.

- **Play site (`/`, `/slot`, `/lottery`, `/promotions`, `/bets`)**: Six invented slot and lottery games with PixiJS scenes, one shared balance, check-in rewards, cashback, VIP levels, and play history.
- **Simulation Lab (`/lab/slot`, `/lab/lottery`)**: Batch simulations up to 1,000,000 trials in a Web Worker.
- **Behind the Game (`/lab/behind/slot`, `/lab/behind/lottery`)**: Interactive RNG repeatability demo, exact outcome probabilities, pay tables, expected value, house edge, and volatility comparisons.
- **Fairness Lab (`/lab/fairness`)**: Hypothetical fair and unfair scenarios tested with chi-squared goodness-of-fit, RTP z-tests, and payout audits.
- **Long-Term & Population Simulation (`/lab/long-term`, `/lab/population`)**: RTP convergence on a logarithmic axis, bankroll depletion, and multi-player distributions up to 10,000 virtual players.
- **Financial & Time Impact (`/lab/impact`)**: Turnover, expected net loss, time comparisons, and alternative-use estimates.
- **Psychology Lab (`/lab/psychology`)**: Nine interactive demonstrations of gambling psychology concepts.
- **Knowledge Center (`/lab/knowledge`)**: Glossary, concept articles, common misconceptions, verified references, and support resources (Thailand Mental Health Hotline 1323).
- **Local History, Reports, Sharing & Settings (`/lab/history`, `/lab/settings`)**: Saved locally in IndexedDB with URL-fragment configuration sharing and offline PWA support.

## Requirements

- Node.js 26.7+
- pnpm 11+

## Commands

```bash
pnpm install      # Install dependencies
pnpm dev          # Run local dev server
pnpm build        # Type-check, build production bundle, and generate route pages
pnpm preview      # Preview production build locally
pnpm typecheck    # Run TypeScript checks (app and pure engine)
pnpm test         # Run Vitest unit and integration tests
pnpm bench        # Run engine benchmarks
pnpm lint         # Run ESLint with folder boundary checks
pnpm format       # Format code with Prettier
```

## Status

All three build phases are finished, and the site is not deployed yet. See `CONTEXT.md` section 17 for the acceptance results and the open items.

## Deployment

- The app builds for GitHub Pages at `/mindslot888/` (override with `BASE_PATH` and `SITE_URL` environment variables).
- A push to the `release` branch deploys the site through `.github/workflows/deploy.yml`. First, set GitHub Actions as the Pages source, and allow `release` in the `github-pages` environment.
- Using Cloudflare as a CDN requires a custom domain and is left for later.

## License

See [LICENSE](LICENSE).
