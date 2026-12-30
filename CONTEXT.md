# MindsLot888 build context

This file is the full specification for MindsLot888, a free web app that teaches how online gambling works by letting people run experiments with virtual credits. It is written for an AI coding agent that builds the system in three phases.

## 0. How to use this file

### Build prompts

`BUILD_PROMPTS.md` holds one prompt for each phase in section 16. Run each prompt in a new session.

### Rules for the building agent

- Sending a prompt from `BUILD_PROMPTS.md` approves the dependencies in section 4 and the automated tests in section 15. Ask before you add anything else.
- All other rules in `AGENTS.md` still apply, including no commits, no pushes, and no agent attribution.
- If this file and a file in `docs/documents/` disagree, follow this file. Section 18 records each conflict and its resolution.
- If this file does not answer a question, choose the simplest option that respects section 2, and list the choice in your final report.
- Build only the phase that the prompt names.
- Do not leave stubs, `TODO` comments, or dead links in a finished phase. The one exception is the shared temporary page for routes that a later phase builds. Phase 3 removes it.
- In phase 3, update the project sections of `AGENTS.md` (project summary, tech stack, commands, structure) to match the finished code, and remove their "planned" labels. Do not change its behavioral rules.

### Source documents

| File in `docs/documents/` | Owns |
| --- | --- |
| `PRODUCT_VISION.md` | Problem, goals, principles, non-goals |
| `TARGET_AUDIENCE.md` | Audience and tone |
| `FEATURE_SCOPE.md` | Feature list and MVP criteria |
| `GAMBLING_MACHANIC.md` | Concepts, misconceptions, research rules |
| `SIMULATION_DESIGN.md` | Engine modules and modes |
| `SYSTEM_ARCHITECTURE.md` | Layers and dependency rules |
| `TECHNICAL_STACK.md` | Libraries |
| `DESIGN_CONCEPT.md` | Visual direction |
| `image-concept/` | Screenshots of real casino sites. Git ignores this folder, so it may be missing. Section 12 describes what to take from it. |

## 1. Product

**Direction.** Anti-gambling interactive lab. The core loop is **Experiment, Reveal, Understand**: the user runs an experiment, sees the mechanism behind the result, and reads what it means.

**Two sites in one app.** The play site at `/` looks and behaves like a real online casino, including the mechanics that keep people playing. MindsLot Lab at `/lab` explains those mechanics and the numbers behind them. They have separate layouts, menus, and credits, and a permanent link in each direction.

**Problem.** Many players believe gambling can produce steady income. They cannot see the house edge, and verbal warnings alone may not change their minds.

**Audience.** Active gamblers, people about to start, and their friends and family come first. The general public is second, and educators are third. Assume no knowledge of mathematics or programming, and assume a phone.

**What a user should understand after using the app:**

1. The house has an advantage even when the game is perfectly random.
2. A short-term win does not predict long-term profit.
3. A player cannot easily tell a fair game from a dishonest one.
4. Gambling costs money and time, and both add up.

**MVP completion criteria.** The finished app must let a user do all of the following without an account:

- Run Slot and Lottery experiments, both short-term and long-term.
- Read explanations of RNG, RTP, house edge, and probability.
- Compare fair and unfair scenarios.
- See financial and time impact.
- Keep data on their own device.
- Use the app on mobile and desktop.

## 2. Hard constraints

These rules override every other instruction in this file.

### Never build

- Real money, deposits, withdrawals, payments, or exchangeable credits. The play site has no deposit or withdraw button, not even a fake one.
- Accounts, sign-in, a backend, a remote database, analytics, or tracking.
- Links to gambling sites, affiliate content, or real operator and game names.
- Betting strategies, outcome prediction, or advice on beating a game.
- A win, jackpot, or promotion that the app does not really pay in virtual credits.
- Any mechanism that secretly changes outcomes, or that changes outcomes based on one user's behavior.

### Play site rules

The owner decided that the play site copies the keep-playing mechanics of real sites. It may use a check-in streak, cashback, free credits, VIP levels, a winners list, win celebrations, turbo, and autoplay. These limits still apply:

- Keep the educational notice on screen on every page, above every dialog and win screen.
- Label invented players and winners as simulated.
- Say that credits are virtual wherever a promotion offers them.
- Use the published odds of the selected scenario. Bonuses, balance, and behavior never change an outcome.
- Show the RTP of every game on its card and on its page.
- A win may show the payout in large text. Always show the net result under it. The play history shows net results.
- Respect reduced motion. The app has no audio.

### Lab rules

- Never play a celebration for any result. No confetti, coin showers, or flashing.
- Show every result as a net amount. If the player wagers 10 and receives 5, show "Net loss 5", never "Win 5".
- Keep the educational notice visible on every page.
- Do not present near misses as "almost won" outside the Psychology Lab lesson about them.

### Honesty rules

- Show the assumptions beside every projection and every scenario.
- Label every scenario as hypothetical. State that no scenario describes a real website.
- Never state that a statistical anomaly proves cheating.
- Do not claim that all gambling sites manipulate results.
- Keep verified facts, assumptions, and hypothetical scenarios visibly separate.

### Tone

Use plain language. Do not blame, shame, frighten, or lecture. Offer help resources where losses or harm are discussed.

## 3. Decisions already made

| Topic | Decision |
| --- | --- |
| Sites | A casino-style play site at `/` and MindsLot Lab at `/lab`, with separate layouts and menus |
| Scope | All 13 feature areas. Game models: Slot and Lottery only. |
| Later games | Dice, Roulette, Baccarat, Blackjack, Crash, Hi-Lo, Plinko. Show them as non-interactive "Coming later" cards. |
| Hosting | GitHub Pages at `/mindslot888/` |
| Languages | Thai (default) and English |
| Themes | Dark (default) and a derived light theme |
| Artwork | The owner's 39 pictures in `public/images/artwork/`, listed in `docs/ARTWORK.md` |
| Export and import | Not in this build. No CSV, JSON, or image export, and no data import. Share links stay. |
| Currency | Virtual "credits" (Thai: เครดิตจำลอง). Never show a baht sign on credits. The Impact page may show baht, because its inputs are the user's own real-life estimates. |

## 4. Technology

The versions below were installed together on 2026-12-30 with Node 26.7 and pnpm 11.24. A small app that imported the main runtime libraries built with Vite and passed Vitest and ESLint. Use these major versions. Keep `pnpm-lock.yaml` in the working tree.

| Purpose | Package and version |
| --- | --- |
| Language | `typescript` **6.0.x** |
| UI | `react` 19.3, `react-dom` 19.3 |
| Build | `vite` 8.4, `@vitejs/plugin-react` 6.4 |
| Styling | `tailwindcss` 4.3, `@tailwindcss/vite` 4.3 |
| Components | shadcn/ui on Radix, `lucide-react` 1.96, and the packages that the shadcn command installs: `radix-ui`, `class-variance-authority`, `cn`, `shadcn`, `tw-animate-css` |
| Routing | `react-router` 8.5 |
| State and validation | `zustand` 5.1, `zod` 4.6 |
| Storage | `dexie` 4.4 |
| Animation | `motion` 15.0, `gsap` 3.15 |
| Canvas | `pixi.js` 8.24, `@pixi/react` 9.0 |
| Charts | `echarts` 6.1 |
| i18n | `i18next` 27.2, `react-i18next` 18.0 |
| Engine | `seedrandom` 3.0.5, `simple-statistics` 8.0, `decimal.js` 10.6 |
| Worker | `comlink` 4.4 |
| Offline | `vite-plugin-pwa` 2.0, `workbox-window` 7.4 (required by `virtual:pwa-register`) |
| Fonts | `@fontsource/kanit` 6.0, `@fontsource/sarabun` 6.0 |
| Tests | `vitest` 5.1, `@testing-library/react` 16.3, `@testing-library/dom` 10.4, `@testing-library/jest-dom` 8.0, `jsdom` 31.3, `fake-indexeddb` 6.2 |
| Quality | `eslint` 10.17, `@eslint/js` 10.0, `typescript-eslint` 8.78, `eslint-plugin-react-hooks` 7.1, `prettier` 3.10 |
| Types | `@types/react` 19.3, `@types/react-dom` 19.3, `@types/node` 26.6 |

### Known traps

- **TypeScript 7 breaks linting.** `typescript-eslint` 8 requires TypeScript below 6.1. Pin `"typescript": "~6.0.3"`.
- **`seedrandom/lib/alea` has no types.** Add `src/engine/rng/alea.d.ts`:

	```ts
	declare module 'seedrandom/lib/alea' {
		export default function alea(seed: string): () => number;
	}
	```

- **PixiJS needs a CSP workaround.** PixiJS 8 generates code at runtime. Import `pixi.js/unsafe-eval` before you create a Pixi application, so that the CSP in section 14 can omit `unsafe-eval`.
- **Zod 4 also generates code at runtime.** Put `z.config({ jitless: true })` in its own module, `shared/schemas/zod-setup.ts`. Import that module first in `main.tsx` and in the worker entry file. A call in the body of `main.tsx` runs too late, because imported schemas already exist by then.
- **`RouterProvider`** is imported from `react-router/dom`. `createBrowserRouter` is imported from `react-router`.
- **The unsplit bundle is about 1.8 MB.** Load every route lazily. Import ECharts through `echarts/core`, and load PixiJS and GSAP only in the single-trial view.
- **shadcn/ui defaults to a different base library.** Set the `@/*` path alias in `tsconfig.json` and `vite.config.ts` first. Then run `pnpm dlx shadcn@4.24.1 init -t vite -b radix -p nova -y`. The command writes to `src/components` and `src/lib`. Move those files under `src/shared` and update the aliases in `components.json` before you add more components. The command also installs `@fontsource-variable/geist` and sets it as the font. Remove that package and its CSS.

### Package scripts

`dev`, `build` (type-check, `vite build`, then the route page script in section 14), `preview`, `typecheck`, `lint`, `format`, `test` (`vitest run`), `bench` (`vitest bench`).

## 5. Architecture

```mermaid
flowchart TD
    UI[Pages and features] --> Services[Services]
    UI --> Stores[Zustand stores]
    Services --> Stores
    Services --> Client[Worker client]
    Client --> Worker[Web Worker with Comlink]
    Worker --> Engine[Pure TypeScript engine]
    Services --> Repos[Repositories]
    Repos --> Dexie[IndexedDB through Dexie]
    UI --> Render[PixiJS scenes and GSAP]
    UI --> Charts[ECharts]
```

### Folders

```text
src/
  app/            routes/, layouts/, providers/, i18n/ (setup, th/, en/)
  features/       casino/, lab-home/, simulation-lab/, behind-the-game/, fairness-lab/,
                  long-term-simulation/, population-simulation/, financial-impact/,
                  psychology-lab/, knowledge-center/, experiment-history/,
                  experiment-report/, settings/
  engine/         core/, rng/, mathematics/, models/slot/, models/lottery/,
                  simulation/, statistics/, balance/, fairness/, index.ts
  rendering/      pixi/, scenes/, animations/
  services/       simulation, casino, experiment, report, share-link
  workers/        simulation.worker.ts, client.ts
  stores/         settings, simulation, casino
  storage/        database/, repositories/, migrations/
  shared/         components/ (ui/, charts/, Placeholder.tsx), hooks/, utils/,
                  types/, schemas/, constants/
  styles/
scripts/          create-route-pages.ts
tests/            integration and statistical tests. Unit tests sit beside their source.
```

Create a folder only when it has a file.

### Dependency rules

Enforce these rules with ESLint `no-restricted-imports`, one override per folder:

- `engine/` imports only `seedrandom`, `simple-statistics`, `decimal.js`, and its own files. Check it with a separate `tsconfig.engine.json` whose `lib` is `["ES2023"]`, so that any browser API fails type checking.
- `workers/` and all other folders import the engine only through `engine/index.ts`.
- `rendering/` receives finished outcomes. It never imports `engine/rng` or creates randomness that affects a result.
- `features/` never imports `dexie` or `storage/database`. It uses services.
- `shared/` never imports `features/`.
- Components do not calculate statistics. The engine or a service does.

### State ownership

| State | Owner |
| --- | --- |
| Theme, language, reduced motion | `settings` store, saved to `localStorage` |
| Active run, progress, current summary | `simulation` store, not persisted |
| Play site balance, bonuses, totals, last 100 rounds | `casino` store, saved to `localStorage` |
| Form fields, open dialogs, tabs | React component state |
| Experiments, saved setups | IndexedDB through repositories |

Never put per-trial results of a batch in Zustand.

## 6. Domain types

These shapes are the contract between the engine, worker, storage, and UI. Keep names and meanings. Define the Zod schemas in `shared/schemas/`, and check at compile time that they match the engine types.

```ts
/** Integer. 100 minor units = 1 credit. */
type MinorUnits = number;
/** Integer. 100 = 1.00x. The multiplier is the total returned, including the stake. */
type MultiplierX100 = number;

type SlotSymbol = 'SEVEN' | 'CROWN' | 'BELL' | 'GEM' | 'CLOVER' | 'CHERRY' | 'BLANK';
type SlotOutcome =
	| 'SEVEN3' | 'CROWN3' | 'BELL3' | 'GEM3' | 'CLOVER3'
	| 'CHERRY3' | 'CHERRY2' | 'CHERRY1' | 'LOSS';

type LotteryBet =
	| { type: 'twoDigit'; pick: string }        // /^\d{2}$/
	| { type: 'threeStraight'; pick: string }   // /^\d{3}$/
	| { type: 'threeAnyOrder'; pick: string }   // three different digits
	| { type: 'runDigit'; pick: string };       // /^\d$/

type SlotScenarioId =
	| 'slot-standard' | 'slot-low-return' | 'slot-low-volatility' | 'slot-high-volatility';
type LotteryScenarioId = 'lottery-standard' | 'lottery-higher-payout';
type FairnessId = 'fair-control' | 'altered-odds' | 'short-pay' | 'biased-drum';

type GameSelection =
	| { modelId: 'slot'; scenarioId: SlotScenarioId }
	| { modelId: 'lottery'; scenarioId: LotteryScenarioId; bet: LotteryBet };

interface StopConditions {
	/** true: stop when the balance cannot cover the next wager. */
	stopWhenDepleted: boolean;
	/** Stop when balance - initialBalance >= this value. */
	profitTarget?: MinorUnits;
	/** Stop when initialBalance - balance >= this value. */
	lossLimit?: MinorUnits;
}

interface ExperimentConfig {
	schemaVersion: 1;
	game: GameSelection;
	initialBalance: MinorUnits; // 100 to 100_000_000
	wager: MinorUnits;          // 100 to 100_000, a multiple of 100
	trials: number;             // 1 to 1_000_000
	seed: string;               // 1 to 64 characters
	stop: StopConditions;
}

type StopReason = 'trialsCompleted' | 'depleted' | 'profitTarget' | 'lossLimit';

interface RunSummary {
	trials: number;                          // trials that ran
	totalWagered: MinorUnits;
	totalPaid: MinorUnits;
	net: MinorUnits;                         // totalPaid - totalWagered
	finalBalance: MinorUnits;
	observedRtp: number | null;              // null when totalWagered is 0
	outcomeCounts: Record<string, number>;
	netWinTrials: number;                    // payout > wager
	breakEvenTrials: number;                 // payout === wager
	partialReturnTrials: number;             // 0 < payout < wager
	totalLossTrials: number;                 // payout === 0
	maxDrawdown: MinorUnits;
	payoutMismatches: number;                // trials paid differently from the declared table
	stopReason: StopReason;
	timeline: { trial: number; balance: MinorUnits }[];          // evenly spaced, at most 501 points
	rtpTimeline: { trial: number; observedRtp: number }[];       // log-spaced, at most 201 points
}

/** Runs always use stopWhenDepleted: false. biased-drum always bets twoDigit '37'. */
interface FairnessConfig {
	schemaVersion: 1;
	fairnessId: FairnessId;
	initialBalance: MinorUnits;
	wager: MinorUnits;
	trials: number;
	seed: string;
}

type FairnessStatus =
	| 'insufficient' | 'consistent' | 'unusual' | 'inconsistent' | 'payoutMismatch';

interface FairnessResult {
	actual: RunSummary;
	/** The declared model, run with the same seed and trials. */
	control: RunSummary;
	/** Slot outcomes, or units digits '0' to '9' for the lottery. */
	categories: { key: string; declaredProbability: number; observedCount: number }[];
	chiSquared: { statistic: number; degreesOfFreedom: number; pValue: number } | null;
	rtpTest: { z: number; pValue: number };
	status: FairnessStatus;
}

interface TrialResult {
	index: number;
	outcome: string;
	detail:
		| { modelId: 'slot'; reels: [SlotSymbol, SlotSymbol, SlotSymbol] }
		| { modelId: 'lottery'; draw: string };
	wager: MinorUnits;
	payout: MinorUnits;
	balanceBefore: MinorUnits;
	balanceAfter: MinorUnits;
}

interface RecordBase {
	id: string;              // crypto.randomUUID()
	createdAt: string;       // ISO 8601
	title: string;
	note: string;            // user text, empty by default, at most 2,000 characters
	engineVersion: string;
	modelVersion: string;
}

type ExperimentRecord = RecordBase & (
	| {
			kind: 'single' | 'batch' | 'comparison';
			runs: { label: string; config: ExperimentConfig; summary: RunSummary }[]; // at least 1
	  }
	| { kind: 'fairness'; config: FairnessConfig; result: FairnessResult }
	| {
			kind: 'population';
			config: ExperimentConfig; // trials is the number per player
			players: number;
			summary: PopulationSummary;
	  }
);

interface PopulationSummary {
	players: number;
	aheadPlayers: number;         // final balance > initial balance
	evenPlayers: number;          // final balance === initial balance
	behindPlayers: number;        // final balance < initial balance
	depletedPlayers: number;      // final balance < wager
	meanNet: number;
	medianNet: number;            // the same value as p50
	percentiles: Record<'p5' | 'p25' | 'p50' | 'p75' | 'p95', number>; // of net
	houseProfit: MinorUnits;      // sum of wagers - sum of payouts
	histogram: { from: number; to: number; count: number }[]; // of net, edges may be fractions
	samplePaths: { trial: number; balance: MinorUnits }[][];  // first 20 players, at most 101 points each
}
```

Population rules:

- Calculate percentiles with `quantileSorted` from `simple-statistics` on the sorted net values.
- The histogram has 30 equal bins between the lowest and highest net. The last bin includes its upper edge. If every net is equal, return one bin where `from` equals `to`.
- Record sample path points after trials `ceil(k * trials / 100)` for `k` from 1 to 100, without duplicates, and after the last trial that ran.

Export `ENGINE_VERSION = '1.0.0'` and one version per game model. Increase a version when a change alters any result for an existing configuration.

Each game model implements one interface:

```ts
interface GameModel<Outcome extends string, Detail> {
	id: string;
	version: string;
	/** Exact probabilities. Each is ways / totalWays, using integers. */
	distribution(): { outcome: Outcome; ways: number; multiplier: MultiplierX100 }[];
	/** Consumes a fixed number of random values. */
	draw(rng: () => number): Detail;
	classify(detail: Detail): Outcome;
	/** Categories for the frequency test in section 9, with exact probabilities. */
	auditDistribution(): { key: string; ways: number }[];
	/** Maps one draw to a key in auditDistribution(). */
	auditKey(detail: Detail): string;
}
```

For the slot, the audit categories are the nine outcomes. For the lottery, they are the units digits `0` to `9`. A fairness run counts `auditKey` for each trial and compares the counts with the declared model's `auditDistribution()`. Other runs do not count them.

A registry maps `modelId` to a factory. The runner, statistics, and mathematics modules never branch on `modelId`.

## 7. Engine rules

### Randomness

- Create the generator with `alea(`${seed}/${streamIndex}`)` from `seedrandom/lib/alea`.
- A single run uses stream 0. Player `i` in a population uses stream `i`, starting at 0.
- Every arm of a comparison uses stream 0 with the same seed, so that luck is held equal.
- Convert to an integer with `Math.floor(rng() * n)`.
- The UI creates default seeds with `crypto.getRandomValues`. The engine never creates a seed and never calls `Math.random`.
- Explain in the UI that this generator is for reproducible experiments and is not cryptographically secure.

### Trial loop

1. If `stopWhenDepleted` is true and `balance < wager`, stop with `depleted`.
2. Draw and classify the outcome.
3. Calculate `payout = wager * multiplier / 100`. The result is always an integer, because the wager is a multiple of 100.
4. Update the balance, peak balance, and drawdown. The peak starts at `initialBalance`. Drawdown is the peak minus the current balance.
5. Check `profitTarget`, then `lossLimit`.

When `stopWhenDepleted` is false, the balance may go below zero. The RTP convergence experiments need this mode. Label it "Unlimited credit, for measurement" (Thai: "ไม่จำกัดเครดิต ใช้เพื่อวัดผล").

A paused or resumed run gives the same result as an uninterrupted run.

### Timelines

- **`timeline`.** Record the balance after trials `ceil(k * trials / 500)` for `k` from 1 to 500, without duplicates. The UI adds the starting balance as trial 0.
- **`rtpTimeline`.** Record the observed RTP after trials `round(trials ** (k / 199))` for `k` from 0 to 199, without duplicates. These points show early convergence on a logarithmic axis.
- If a run stops early, also record its last trial in both timelines.

### Theoretical values

Calculate these values exactly from `distribution()`. Let `p = ways / totalWays` and `m = multiplier / 100`.

- RTP is the sum of `p * m`. House edge is `1 - RTP`.
- Expected value per trial is `wager * (RTP - 1)`.
- Hit frequency is the sum of `p` where `m > 0`.
- Net-win frequency is the sum of `p` where `m > 1`.
- Variance is the sum of `p * m²`, minus `RTP²`. The standard deviation is its square root and measures volatility per unit wagered.

Add integer totals first. Divide once, with `decimal.js`.

## 8. Game models

All odds and payouts below are invented for teaching. They are not data from any real game. The numbers were calculated by listing every combination.

### 8.1 Slot

The slot has three reels, one payline, and 32 stops per reel. The reels are independent and use the same weights. Reels are drawn from left to right with one random value each. Find the symbol by walking the cumulative weights in this order: SEVEN, CROWN, BELL, GEM, CLOVER, CHERRY, BLANK.

**Classification.** Three identical symbols other than BLANK give that symbol's `3` outcome. Otherwise, exactly two CHERRY symbols in any position give `CHERRY2`, and exactly one gives `CHERRY1`. Everything else is `LOSS`, including three BLANK symbols.

**Reel weights:**

| Weight set | SEVEN | CROWN | BELL | GEM | CLOVER | CHERRY | BLANK |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `standard` | 2 | 3 | 4 | 5 | 6 | 5 | 7 |
| `lowVol` | 2 | 3 | 4 | 5 | 6 | 7 | 5 |
| `highVol` | 1 | 2 | 4 | 5 | 6 | 4 | 10 |
| `altered` | 1 | 2 | 3 | 4 | 6 | 5 | 11 |

**Payout multipliers.** These are `MultiplierX100` values, so 30000 means 300x.

| Pay table | SEVEN3 | CROWN3 | BELL3 | GEM3 | CLOVER3 | CHERRY3 | CHERRY2 | CHERRY1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `standard` | 30000 | 12000 | 6000 | 3000 | 1800 | 2000 | 300 | 50 |
| `lowReturn` | 20000 | 10000 | 5000 | 2800 | 1800 | 2000 | 300 | 50 |
| `lowVol` | 10000 | 4000 | 2500 | 1500 | 1200 | 800 | 200 | 100 |
| `highVol` | 650000 | 80000 | 12000 | 4000 | 1000 | 1000 | 200 | 0 |
| `shortPay` | 10000 | 6000 | 3000 | 3000 | 1800 | 2000 | 300 | 50 |

**Ways out of 32,768:**

| Weight set | SEVEN3 | CROWN3 | BELL3 | GEM3 | CLOVER3 | CHERRY3 | CHERRY2 | CHERRY1 | LOSS |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `standard` | 8 | 27 | 64 | 125 | 216 | 125 | 2025 | 10935 | 19243 |
| `lowVol` | 8 | 27 | 64 | 125 | 216 | 343 | 3675 | 13125 | 15185 |
| `highVol` | 1 | 8 | 64 | 125 | 216 | 64 | 1344 | 9408 | 21538 |
| `altered` | 1 | 8 | 27 | 64 | 216 | 125 | 2025 | 10935 | 19367 |

**Public scenarios:**

| `scenarioId` | Weights | Pay table | RTP | House edge | Std. deviation | Hit frequency | Net-win frequency |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `slot-standard` (default) | `standard` | `standard` | 95.0943% | 4.9057% | 6.9065 | 41.275% | 7.904% |
| `slot-low-return` | `standard` | `lowReturn` | 88.2889% | 11.7111% | 5.4222 | 41.275% | 7.904% |
| `slot-low-volatility` | `lowVol` | `lowVol` | 95.1111% | 4.8889% | 2.7207 | 53.659% | 13.605% |
| `slot-high-volatility` | `highVol` | `highVol` | 94.8120% | 5.1880% | 38.4703 | 5.560% | 5.560% |

Teaching points built into these numbers:

- `slot-standard` "hits" on 41% of spins, but 33.371% of spins return only half the wager. Those are losses disguised as wins.
- `slot-standard` and `slot-low-return` have identical hit frequency, so how often a player hits does not reveal which game has the lower RTP.
- The three scenarios near 95% RTP have very different volatility. Low volatility does not remove the house edge.

### 8.2 Lottery

Each round draws one number from `000` to `999`. Draw the hundreds, tens, and units digits in that order, with one random value each. Players may bet on one bet type per experiment.

| Bet type | Wins when | Probability |
| --- | --- | --- |
| `twoDigit` | The last two digits equal the pick, in order | 1/100 |
| `threeStraight` | All three digits equal the pick, in order | 1/1000 |
| `threeAnyOrder` | The three digits are a permutation of the pick | 6/1000 |
| `runDigit` | The pick appears at least once in the three digits | 271/1000 |

The outcomes are `WIN` and `LOSS`.

| `scenarioId` | `twoDigit` | `threeStraight` | `threeAnyOrder` | `runDigit` |
| --- | --- | --- | --- | --- |
| `lottery-standard` (default): multiplier | 70x | 500x | 100x | 2.4x |
| `lottery-standard`: RTP | 70.00% | 50.00% | 60.00% | 65.04% |
| `lottery-standard`: std. deviation | 6.965 | 15.803 | 7.723 | 1.067 |
| `lottery-higher-payout`: multiplier | 90x | 800x | 130x | 3.2x |
| `lottery-higher-payout`: RTP | 90.00% | 80.00% | 78.00% | 86.72% |
| `lottery-higher-payout`: std. deviation | 8.955 | 25.286 | 10.040 | 1.422 |

The default bet is `twoDigit` with the pick `37`.

### 8.3 Unfair scenarios

Unfair scenarios exist only in the Fairness Lab. `ExperimentConfig` cannot represent them, so the Simulation Lab cannot list or accept them. Each one separates what the game **declares** from what it **does**, and the UI reveals both after the run.

| `fairnessId` | Declared | Actual | Actual RTP |
| --- | --- | --- | --- |
| `fair-control` | `slot-standard` | The same as declared | 95.0943% |
| `altered-odds` | `slot-standard` | `altered` weights with the `standard` pay table | 69.3680% (std. deviation 3.8479) |
| `short-pay` | `slot-standard` | `standard` weights with the `shortPay` pay table | 79.4083% (std. deviation 3.7775) |
| `biased-drum` | `lottery-standard`, uniform digits | Units digits 0 to 4 have weight 14 each, and 5 to 9 have weight 6 each | 42.00% for `twoDigit` pick `37` |

The rules are fixed before a run and are identical for every virtual player. The biased drum keeps the hundreds and tens digits uniform. A pick that ends in 0 to 4 gains from it, so for pick `12` the RTP is 98.00%. Explain this in the reveal.

### 8.4 Golden values

Use these results as deterministic tests. They come from a reference engine that follows sections 7 and 8. Every case uses the seed `mindslot-demo`, an initial balance of 100,000 minor units, and a wager of 1,000 minor units.

- **Raw generator.** `alea('mindslot-demo/0')` first returns `0.7047716956585646`, `0.6803573169745505`, `0.06201760075055063`.
- **Slot, first five trials of `slot-standard`:**

	| Trial | Reels | Outcome | Payout |
	| --- | --- | --- | --- |
	| 1 | CHERRY CHERRY SEVEN | CHERRY2 | 3000 |
	| 2 | BLANK BLANK GEM | LOSS | 0 |
	| 3 | CLOVER GEM BLANK | LOSS | 0 |
	| 4 | GEM CHERRY BLANK | CHERRY1 | 500 |
	| 5 | CHERRY CLOVER BELL | CHERRY1 | 500 |

- **Slot, 1,000 trials of `slot-standard`, `stopWhenDepleted: false`.** Final balance 20,500. Total paid 920,500. Maximum drawdown 157,000. Counts from SEVEN3 to LOSS, in the table order: 0, 0, 3, 5, 7, 5, 67, 327, 586.
- **The same run with `stopWhenDepleted: true`.** It stops after 180 trials with `depleted`. Final balance 500. Total paid 80,500. Maximum drawdown 101,500.
- **Slot, 1,000,000 trials, `stopWhenDepleted: false`.** Observed RTP is 0.942339 for `slot-standard`, 0.876849 for `slot-low-return`, 0.947937 for `slot-low-volatility`, and 0.906762 for `slot-high-volatility`.
- **Lottery, first ten draws.** 760, 984, 537, 378, 652, 444, 925, 176, 997, 120. With `twoDigit` pick `37`, only the third draw wins, and it pays 70,000.
- **Population, 10,000 players, 1,000 trials each, `slot-standard`, `stopWhenDepleted: true`.** 21.55% of players finish ahead, 72.76% are depleted, and the mean net is -27,929.25 minor units.

## 9. Statistics and fairness analysis

### Tests

Run all three checks against the **declared** model:

1. **Outcome frequencies.** Use a chi-squared goodness-of-fit test. Sort categories by expected count and merge from the smallest until each bin expects at least 5. Add any leftover to the last bin. Degrees of freedom are the number of bins minus 1. Use the categories from `auditDistribution()`, so that the lottery is tested on its units digit instead of `WIN` and `LOSS`.
2. **RTP.** Calculate `z = (observedRtp - declaredRtp) / (declaredSd / sqrt(n))` with a two-sided p-value.
3. **Payout audit.** Compare each payout with the declared pay table for the outcome shown. Report `payoutMismatches`.

`simple-statistics` does not return a chi-squared p-value. Implement the upper regularized incomplete gamma function `Q(df / 2, x / 2)` with a series for `x < a + 1` and a continued fraction otherwise. Test it with these values: `Q(0.5, 3.841459 / 2) = 0.05`, `Q(1, 9.21034 / 2) = 0.01`, `Q(4, 26.12448 / 2) = 0.001`, each to within 1e-6.

### Result status

| Status | Rule | English copy |
| --- | --- | --- |
| `insufficient` | `n` is below 10,000, or a test cannot form two bins | "Not enough trials to judge" |
| `consistent` | Both p-values are at least 0.01, and there are no payout mismatches | "Consistent with the declared odds" |
| `unusual` | The lower p-value is from 0.001 up to 0.01 | "Unusual. Repeat with a new seed" |
| `inconsistent` | A p-value is below 0.001 | "Does not match the declared odds" |
| `payoutMismatch` | At least one payout mismatch | "Paid differently from the declared pay table" |

Check `payoutMismatch` first, because it is direct evidence and does not depend on sample size. Then check the others from top to bottom. Below 10,000 trials the rare large payouts make the RTP test unreliable.

Always show this limitation beside the status: "A statistical difference is a reason to investigate. It does not prove cheating. A matching result does not prove fairness." An outsider sees only their own results and could not run a test this large without heavy losses.

### Sample size

To show how many trials are needed to detect an RTP difference, with a 0.001 significance level and at least about 80% power for these scenarios, use:

`n = ceil(((3.2905 + 0.8416) * declaredSd / abs(declaredRtp - actualRtp))²)`

This gives 12,306 trials for `altered-odds` and 33,100 for `short-pay`. Show the cost of running that many trials: `n * wager`, and the expected loss. For `fair-control`, show "There is no difference to detect" instead, because the formula would divide by zero.

A reference check with 400 seeds per case supports the 100,000-trial default. At that size the RTP test flagged all 400 `altered-odds` runs, all 400 `short-pay` runs, and none of the 400 fair runs.

## 10. Worker and services

- Use one module worker with Comlink: `new Worker(new URL('./simulation.worker.ts', import.meta.url), { type: 'module' })`.
- The worker exposes `runBatch`, `runComparison`, `runFairness`, `runPopulation`, `pause`, `resume`, and `cancel`. Each run takes a `runId` and a `Comlink.proxy` progress callback.
- Process trials in chunks of 10,000. Between chunks, yield with a macrotask so that `pause` and `cancel` messages can arrive.
- Send progress at most 10 times per second.
- Ignore any progress or result whose `runId` is not the active run.
- Starting a new run cancels the active one. A cancelled run is not saved.
- If the worker crashes, set the `error` status, terminate the worker, and create a new one on the next run.
- Single trials run on the main thread through the simulation service. The engine calculates the result before any animation starts.

Model the run status as one discriminated union: `idle`, `running` (with `runId` and progress), `paused`, `done`, `cancelled`, `error`.

**Limits.** 1,000,000 trials per run. 10,000 players and 1,000 trials per player in a population. The reference engine ran one million slot trials in about 30 ms, and the largest population in under 0.3 s, in Node 26 on a development Mac. It had no timeline or progress reporting, and phones will be slower. Add a `vitest bench` file and report its results.

**Flow.** The form builds a configuration, Zod validates it, the service sends it to the worker, the worker returns a summary, the store updates, and the repository saves the record.

## 11. Features and routes

All routes sit below `/mindslot888/`. Every page is lazy-loaded, has a page title in both languages, and works with an empty database.

| Route | Page |
| --- | --- |
| `/` | Play site home |
| `/slot`, `/lottery` | Games of one category |
| `/slot/:gameId`, `/lottery/:gameId` | Game page |
| `/promotions` | Check-in, cashback, and VIP level |
| `/bets` | Play history |
| `/lab` | Lab home |
| `/lab/:modelId` | Simulation Lab for `slot` or `lottery` |
| `/lab/behind/:modelId` | Behind the Game |
| `/lab/fairness` | Fairness Lab |
| `/lab/long-term` | Long-term simulation |
| `/lab/population` | Population simulation |
| `/lab/impact` | Financial and time impact |
| `/lab/psychology`, `/lab/psychology/:topicId` | Psychology Lab |
| `/lab/knowledge`, `/lab/knowledge/:slug` | Knowledge Center |
| `/lab/history`, `/lab/history/:id` | Experiment history and report |
| `/lab/settings` | Settings and data management |
| `*` | Not found, with a link home |

### 11.1 Play site

One balance covers every game. A new player starts with 1,000 credits. The wager can change at any time without a reset.

- **Layout.** Notice, header with the wordmark, menu, balance, and language switch, and a bottom navigation below 1024 px: Home, Slots, Lottery, Promotions, My bets. The footer explains the simulation and links to the lab. The play site is always dark.
- **Home.** Banner carousel (5 seconds, with a pause button), categories, game covers, simulated winners, and "Coming soon" covers. The check-in dialog opens once per browser session while a reward is ready.
- **Games.** Six invented games in `features/casino/catalog.ts`. Each one is a published scenario from section 8: Golden Reels (`slot-standard`), Crown Vault (`slot-high-volatility`), Cherry Lane (`slot-low-volatility`), Night Bells (`slot-low-return`), Quick Draw (`lottery-standard`), and VIP Draw (`lottery-higher-payout`).
- **Slot page.** Scene, balance, wager steps from 1 to 1,000, spin, turbo, maximum wager, autoplay of 10 to 100 rounds with a stop button, and the pay table.
- **Lottery page.** Bet type with its payout, number field, lucky pick, wager steps, and the possible prize on the bet button.
- **Rounds.** `useRound` takes the result from a trial session and pays it before the animation starts. The payout stays hidden in the balance until the animation ends. A change of game, bet, or wager starts a session with a new random seed.
- **Big win.** A payout of at least 10 wagers opens a full-screen celebration for 4 seconds. From 50 wagers, it uses the larger title.
- **Winners.** Invented players. Their amounts follow the pay tables and the wager steps.
- **Promotions.** The 7-day check-in pays 100, 150, 200, 300, 400, 500, and 1,000 credits, and a missed day starts it again. Cashback pays 5% of the net loss since the last claim. A balance below 10 credits offers 500 free credits, beside an "Is the house cheating?" button that opens Behind the Game for the current game. VIP levels depend on the total wagered and give no reward.
- **Reset.** **Reset all data** in the lab settings also resets the play site.

### 11.2 Lab home

Show these blocks in order: hero carousel with three slides, category row, featured simulations and "Coming later" cards, three educational highlights from section 8, the latest experiment or an empty state, and help resources with project information. The carousel advances every 8 seconds, stops after any interaction, and never advances when motion is reduced.

### 11.3 Simulation Lab

- **Setup panel.** Scenario, initial balance, wager, seed with a randomize button, bet type and pick for the lottery, trials, and stop conditions. Defaults: 1,000 credits, a wager of 10, and 1,000 trials. `stopWhenDepleted` is true by default. Show the assumptions and the exact RTP of the selected scenario. **Save setup** stores the configuration under a name, and a **Saved setups** menu loads or deletes one.
- **Batch run.** Preset sizes of 100, 1,000, 10,000, 100,000, and 1,000,000. Show progress, pause, resume, and cancel. Save the result automatically.
- **Results.** Trials, total wagered, total paid, net, observed and theoretical RTP, the four trial types in `RunSummary`, maximum drawdown, and the stop reason. Show the balance chart.
- **Reveal.** Under the results, show a Behind the Game panel that compares the expected net (`-totalWagered * houseEdge`) with the actual net, and links to the full page.

On desktop, put the simulation and the analysis side by side.

### 11.4 Behind the Game

Explain one model with live numbers from the engine:

- What an RNG does, with a control that draws numbers from a seed and shows that the same seed repeats.
- The probability of each outcome as a bar chart and an accessible table.
- The payout structure, and `probability x multiplier` for each row, adding up to the RTP.
- House edge and expected value for a wager that the user enters.
- Volatility across the public scenarios.
- A scenario selector, and a bet type selector for the lottery, because its RTP depends on the bet type.
- Each formula in plain language first, and in symbols second.

### 11.5 Fairness Lab

1. The user picks a `fairnessId` and a sample size. The default size is 100,000.
2. The run uses `stopWhenDepleted: false` and shows the declared game beside the actual results.
3. Before the reveal, ask "Do you think this game matches its declared odds?" with the answers Yes, No, and Cannot tell. Do not score the answer.
4. The reveal shows the actual rules, declared and observed probabilities, declared and observed RTP, the status from section 9, the sample size analysis, and the limitations.
5. Show a side-by-side comparison with the `control` result, which is the declared game run with the same seed. Each scenario is compared with its own declared game, so a lottery is never compared with a slot.

### 11.6 Long-term simulation

- Compare 100, 10,000, and 1,000,000 trials of one configuration, with `stopWhenDepleted: false`.
- Chart observed RTP against trials on a logarithmic x-axis, with a line at the theoretical RTP.
- Chart cumulative net with the expected line.
- Chart the distribution of trial results.
- Compare up to four scenarios with the same seed.
- Offer a bankroll view with `stopWhenDepleted: true` that shows when the balance ran out.
- State that a longer run brings the observed RTP closer to the theoretical RTP, while the expected total loss grows.

### 11.7 Population simulation

The user sets players (100, 1,000, or 10,000), trials per player (up to 1,000), and a scenario. Show the players who finished ahead, finished behind, and ran out of credits, along with the mean, median, percentiles, house profit, histogram, and 20 sample balance paths. Write the explanation from the actual result, because some short lottery settings leave more than half of the players ahead. Explain that some players finish ahead by chance, that winners are the people others hear about, and that the expected house profit is positive in every scenario and grows with the amount wagered.

### 11.8 Financial and time impact

**Inputs:** wager per round, rounds per hour, hours per day, days per week, and a scenario for the house edge. Defaults: 10 baht, 600 rounds, 1 hour, 3 days, and `slot-standard`. For the lottery, replace the first three time inputs with bets per draw and draws per month, with defaults of 5 and 2, add a bet type selector that sets the house edge, and hide the time results.

**Formulas:**

- Rounds per week = rounds per hour x hours per day x days per week.
- A year has 52 weeks. A month is a year divided by 12. A day is a year divided by 365.
- Turnover = rounds x wager. Expected net loss = turnover x house edge.
- With the default values, a year has 93,600 rounds, 936,000 baht in turnover, and an expected loss of about 45,917 baht. Time spent is 156 hours.

Explain that turnover is larger than the money a player brings, because returned money is wagered again. Mark all results as estimates and show every assumption. Let the user add up to five alternative uses with a name and a price, and show how many each loss equals. Default examples, marked as hypothetical prices: a meal (60), a monthly phone plan (300), and a short course (3,000). For time, compare hours with an 8-hour workday. Keep these inputs in component state and never save them automatically.

This page may also use the total from a saved experiment. In that case, show credits instead of baht.

### 11.9 Psychology Lab

Build one page per topic. Each page has a short scenario, one interactive explanation, the research idea, and a "What to notice" note. Interactions end after one demonstration and have no repeat reward.

| `topicId` | Interaction |
| --- | --- |
| `near-miss` | Show SEVEN, SEVEN, GEM beside a plain loss. Both pay 0. On the `standard` weights, the chance that SEVEN, SEVEN is followed by a symbol that makes the result pay 0 is 100/32768, or 0.305%. A CHERRY in third place is excluded, because it returns 0.5x. |
| `gamblers-fallacy` | Show a losing streak and ask for the chance on the next trial. Reveal that it is unchanged, using simulated trials that follow streaks of 5 losses. |
| `loss-chasing` | Compare a flat wager with doubling after each loss over the same outcomes. Show that doubling increases the size of the worst loss and does not change the house edge. Do not present it as a system to use. |
| `illusion-of-control` | The user picks a lottery number, and the app compares it with a random pick over 100,000 draws. |
| `sunk-cost` | Two people have the same balance and different past losses. The future expected value is the same for both. |
| `variable-rewards` | Compare fixed and irregular payout timelines with the same total. |
| `confirmation-bias` | Show a list of results, ask the user to recall the wins, and then show the full net. |
| `losses-disguised-as-wins` | Replay 20 seeded trials. Toggle between "payout shown" and "net shown". |
| `advertising` | Annotate a fictional promotion with hidden conditions, such as a turnover requirement. Mark it clearly as a fictional teaching example. |

Calculate all interactive numbers with the engine. For the `loss-chasing` demonstration, use a fixed list of outcomes from the engine and compute the doubling wager in a separate engine function. Double the wager after any net loss, including a partial return. Return to the starting wager after a net gain, and keep the wager after a break-even trial. Cap the wager at the remaining balance, rounded down to a multiple of 100, and stop when that is 0.

### 11.10 Knowledge Center

Store articles as typed TypeScript objects in both languages. Write original text.

- **Glossary:** RNG, RTP, house edge, expected value, probability, hit frequency, volatility, variance, law of large numbers, drawdown, bankroll, turnover.
- **Concept articles:** how RTP works, why the house wins, luck in the short term, how to read a pay table, what a fair game means.
- **Myths and facts:** the six misconceptions in `GAMBLING_MACHANIC.md` section 7.
- **References:** the list below, with links that open in a new tab with `rel="noopener noreferrer"`.
- **Harm awareness and support:** warning signs in non-judgmental language, how to talk with a family member, and help resources.

Verified references:

| Source | Link |
| --- | --- |
| UK Gambling Commission, RTS 3: game rules and the likelihood of winning | `https://www.gamblingcommission.gov.uk/standards/remote-gambling-and-software-technical-standards/rts-3-rules-game-descriptions-and-the-likelihood-of-winning` |
| UK Gambling Commission, RTS 7: generation of random outcomes | `https://www.gamblingcommission.gov.uk/manual/remote-gambling-and-software-technical-standards/rts-7-generation-of-random-outcomes` |
| Clark et al. (2009), near misses, *Neuron* 61, 481-490 | `https://doi.org/10.1016/j.neuron.2008.12.031` |
| Dixon et al. (2010), losses disguised as wins, *Addiction* 105, 1819-1824 | `https://doi.org/10.1111/j.1360-0443.2010.03050.x` |
| Langer (1975), the illusion of control, *Journal of Personality and Social Psychology* 32, 311-328 | `https://doi.org/10.1037/0022-3514.32.2.311` |
| Tversky and Kahneman (1971), belief in the law of small numbers, *Psychological Bulletin* 76, 105-110 | `https://doi.org/10.1037/h0031322` |
| Arkes and Blumer (1985), the psychology of sunk cost, *Organizational Behavior and Human Decision Processes* 35, 124-140 | `https://doi.org/10.1016/0749-5978(85)90049-4` |

Do not add a reference that you have not opened. Topics without a verified source must say that the page explains a general concept.

**Help resource for Thailand:** Department of Mental Health hotline 1323 (สายด่วนสุขภาพจิต 1323, กรมสุขภาพจิต). Thai news reports describe it as free, open 24 hours, and offering advice about gambling. Render it as a `tel:1323` link. Keep it in one constants file with a `lastChecked` date of 2026-12-30, and advise users to confirm current hours.

### 11.11 History, reports, and sharing

- List saved experiments with filters for kind and model. Allow rename, delete, a user note, and re-run with the same seed.
- A report shows the configuration, seed, versions, statistics, charts, assumptions, and limitations.
- Share links put the configuration in the URL fragment: `/lab/slot#c=<base64url JSON>`. A browser does not send the fragment to the server. Do not include results, titles, notes, or history. Fairness configurations use `/lab/fairness#c=` in the same way. Comparison and population records have no share link.
- When a shared link opens, validate it, show the configuration for review, and wait for the user to run it.
- If a record has a different engine version, warn that a re-run may differ.

### 11.12 Settings and data management

Language, theme, motion (System, Reduced, Full), clear history, and reset all data. State that history exists only in this browser, has no backup, and is lost when the browser data is cleared. Both delete actions need a confirmation dialog that names what will be deleted. Show the estimated storage use from `navigator.storage.estimate()` when available, and warn at 80%.

## 12. Visual design

The play site looks like a real casino site. The lab uses the same palette, but it is calm and analytical. Neither site offers a way to deposit money.

### What to take from the reference images

The references are screenshots of real casino sites and lobbies. Use them for layout only.

The "Take" column applies to both sites. The play site also uses "Hot" badges, a winners list, and promotions.

| Take | Leave out |
| --- | --- |
| Near-black pages with burgundy panels and thin gold borders | Real names, logos, game titles, and artwork |
| Compact mobile header, then a wide banner with dot indicators | Register, login, deposit, withdraw, and referral elements |
| A row of icon tiles for categories | People used as decoration, and any sexualized imagery |
| Dense grid of portrait game covers, 3:4, with rounded corners | Commission tables and jackpot counters |
| Fixed bottom navigation with the active item in a lit gold frame | Floating chat bubbles, and QR codes |
| Desktop sidebar with an outlined active item beside a cover gallery | Countdown timers and urgency messages |
| Gold gradient primary buttons with dark text | Flashing or competing neon colors |

### Tokens

Define these as CSS variables, and map them to the shadcn/ui tokens and Tailwind `@theme`. The ratios are measured WCAG contrast.

| Token | Dark | Light |
| --- | --- | --- |
| `background` | `#0C0A08` | `#FFF4DC` |
| `surface` | `#1A1510` | `#FFFBF2` |
| `surface-accent` | `#380E20` | `#380E20` with ivory text |
| `text` | `#FFF4DC` (18.1:1 on background) | `#0C0A08` (18.1:1 on background) |
| `text-muted` | `#C9B896` (9.3:1 on surface) | `#6B5636` (6.8:1 on surface) |
| `gold-text` | `#D4AF37` (9.4:1 on background) | `#7A5A12` (5.8:1 on background) |
| `gold-highlight` | `#F5D98A` (12.1:1 on burgundy) | `#49351C` (10.6:1 on background) |
| `border` (decorative) | `#49351C` | `#D4AF37` |
| `border-control` (inputs) | `#8A6D3B` (3.7:1 on surface) | `#8F7440` (4.3:1 on surface) |
| `loss` | `#F08A8A` (7.5:1 on surface) | `#A3262F` (7.1:1 on surface) |
| `gain` | `#7FC8A9` (9.3:1 on surface) | `#1F6B4A` (6.2:1 on surface) |
| `info` | `#8FB8DE` (8.7:1 on surface) | `#2A5D8F` (6.6:1 on surface) |

- The play site uses the dark values of these tokens. Its own extra colors are the `--casino-*` variables in `src/styles/index.css`. Do not write color values in play site components.
- Inside `surface-accent`, use the dark-theme values of all text, gold, loss, and gain tokens in both themes. The light values fail contrast on burgundy.
- Do not use `#D4AF37` for text on a light background. Its contrast there is 1.9:1.
- Primary buttons use a gradient of `#F5D98A` to `#D4AF37` with `#0C0A08` text in both themes.
- Never use color alone to show a gain or loss. Add a sign and a word.
- Use Kanit 600 for headings and Sarabun 400 and 600 for body text. Import the Thai and Latin subsets from Fontsource, so that no font loads from another domain.
- Use tabular numbers for statistics. Use 12 px corners for cards and 8 px for controls. Use a 4 px spacing scale.
- Limit glow to one element per screen region.

### Layout

This table describes the lab. Section 11.1 describes the play site.

| Width | Layout |
| --- | --- |
| Below 768 px | Header, notice, content, and fixed bottom navigation. Covers in 2 columns, 3 from 480 px, and 4 from 640 px. Categories scroll horizontally. |
| 768 to 1023 px | The same navigation with covers in 4 columns |
| 1024 px and above | A 240 px sidebar and no bottom navigation. Covers in 4 to 6 columns. Simulation and analysis side by side. |

The bottom navigation has five items: Lab home (หน้าแรก Lab), Lab (ทดลอง), Fairness (ความยุติธรรม), History (ประวัติ), and More (เพิ่มเติม). **More** opens a sheet with all other pages. The sidebar lists every page. Respect safe-area insets, and support a 320 px width without horizontal page scrolling.

### Artwork

The owner supplied 39 pictures. Do not create, generate, download, or copy any other image. `docs/ARTWORK.md` lists the files, sizes, and the command that prepares them.

- Use one component: `<Placeholder assetId ratio label showLabel />`. It shows the picture and gives the label to screen readers. `showLabel` also draws the label over the lower part of the picture. An asset without a picture is a solid color with a centered label.
- Keep the registry in `shared/constants/placeholders.ts` as `assetId`, color, label color, and ratio. The color shows while the picture loads. `artworkUrl(assetId)` returns `images/artwork/<assetId>.webp`, or `undefined` for `lottery-ball`, which has no picture. The `symbol-blank` picture is dull and empty, so that it does not look like a prize.
- In PixiJS, draw each slot symbol as its picture on a dark tile with a gold border. If a picture does not load, show the symbol name as text. Lottery digits are text on a tile.
- `PageBackground` shows a fixed picture behind the pages of both sites: `bg-casino-desktop` on landscape screens and `bg-casino-mobile` on portrait screens. The lab shows it dimmed and in the dark theme only, because light-theme text is not readable on it.
- The service worker caches the pictures for offline use. Keep the full-size originals out of `public/`, because Vite publishes everything in it.
- The wordmark is plain text: "MindsLot888".
- The PWA icon is one SVG file with a solid `#D4AF37` square. Declare it with `sizes: "any"`.
- Interface icons from Lucide are allowed, because they are controls and not artwork.

| `assetId` | Color | Label color | Ratio |
| --- | --- | --- | --- |
| `hero-try` | `#380E20` | `#FFF4DC` | 16:9 mobile, 3:1 desktop |
| `hero-odds` | `#3E2A5C` | `#FFF4DC` | 16:9 mobile, 3:1 desktop |
| `hero-cost` | `#1F4E5F` | `#FFF4DC` | 16:9 mobile, 3:1 desktop |
| `banner-welcome` | `#2A0A18` | `#FFF4DC` | 4:3 mobile, 3:1 desktop |
| `banner-check-in` | `#2A0A18` | `#FFF4DC` | 4:3 mobile, 3:1 desktop |
| `banner-cashback` | `#2A0A18` | `#FFF4DC` | 4:3 mobile, 3:1 desktop |
| `cover-golden-reels` | `#380E20` | `#FFF4DC` | 3:4 |
| `cover-crown-vault` | `#5B2A86` | `#FFF4DC` | 3:4 |
| `cover-cherry-lane` | `#A13D5B` | `#FFF4DC` | 3:4 |
| `cover-night-bells` | `#23406B` | `#FFF4DC` | 3:4 |
| `cover-quick-draw` | `#1F6B4A` | `#FFF4DC` | 3:4 |
| `cover-vip-draw` | `#8C1C2B` | `#FFF4DC` | 3:4 |
| `cover-slot` | `#8C1C2B` | `#FFF4DC` | 3:4 |
| `cover-lottery` | `#2F5D8C` | `#FFF4DC` | 3:4 |
| `cover-coming-later` | `#49351C` | `#FFF4DC` | 3:4 |
| `symbol-seven` | `#1A1510` | `#FFF4DC` | 1:1 |
| `symbol-crown` | `#1A1510` | `#FFF4DC` | 1:1 |
| `symbol-bell` | `#1A1510` | `#FFF4DC` | 1:1 |
| `symbol-gem` | `#1A1510` | `#FFF4DC` | 1:1 |
| `symbol-clover` | `#1A1510` | `#FFF4DC` | 1:1 |
| `symbol-cherry` | `#1A1510` | `#FFF4DC` | 1:1 |
| `symbol-blank` | `#1A1510` | `#FFF4DC` | 1:1 |
| `lottery-ball` | `#F5D98A` | `#0C0A08` | 1:1 |
| `psychology-*` (9 topics) | `#380E20` | `#FFF4DC` | 16:9 |
| `article-*` (6 articles) | `#1F4E5F` | `#FFF4DC` | 16:9 |

Each symbol has its own shape and an accessible name, so that a player can read the result without relying on color.

### Motion

- Slot reels scroll and stop from left to right within 1.2 seconds in total. Lottery digits appear one at a time within 1.2 seconds. The timing is the same for every outcome, with one exception: on the play site, the last slot reel stops after 2.6 seconds when the first two symbols match. The result is already final.
- Show the balance, the result text, and the live announcement only after the animation ends, so that they do not reveal the result early.
- GSAP controls the Pixi scenes. Motion controls page and panel transitions of at most 200 ms. ECharts controls chart transitions.
- **Turbo** on the play site shows the final state at once.
- When motion is reduced, show final states without movement. Follow `prefers-reduced-motion` unless the user overrides it.
- Stop the Pixi ticker when the scene is idle, off screen, or in a hidden tab. Destroy the application when it unmounts.

### Charts

Wrap ECharts in one `Chart` component that handles resizing, theme colors, reduced motion, disposal, and a text summary. Give every chart a title, axis labels with units, and a table alternative. Do not send more than 501 points per line series. Show a legend above the plot only for charts with 2 to 6 series.

## 13. Languages and accessibility

- Thai is the default for a first visit, whatever the browser language. Save the user's choice.
- Bundle translations as TypeScript modules in `src/app/i18n/th/` and `src/app/i18n/en/`, split by feature. Type the English object against the Thai keys so that a missing key fails the build. Do not hard-code UI text in components.
- Read page text with `getMessages(lang)('namespace:key', params)` from `src/app/i18n/messages.ts`. An unknown key or a missing parameter fails the type check, and ESLint rejects Thai text in `.tsx` files. Long content that is already a typed Thai and English pair, such as the Knowledge articles, stays in its data file.
- Format numbers and dates with `Intl`, using `th-TH-u-ca-gregory` and `en-GB`.
- Meet WCAG 2.2 AA. Support full keyboard use, visible focus, labels on all inputs, a skip link, one `h1` per page, and touch targets of at least 44 px.
- Announce each trial result and each finished run in a polite live region. Do not announce every progress update.
- The Pixi canvas is hidden from assistive technology. The same result appears as text beside it.
- Update `<html lang>` when the language changes.

Use this wording for key terms:

| Key | Thai | English |
| --- | --- | --- |
| Notice | แบบจำลองเพื่อการศึกษา ไม่มีการใช้เงินจริง | Educational simulation. No real money. |
| Run one trial | ทดลอง 1 ครั้ง | Run 1 trial |
| Run batch | เริ่มการจำลอง | Start simulation |
| Virtual balance | ยอดเครดิตจำลอง | Virtual balance |
| Wager | เครดิตต่อรอบ | Wager per trial |
| Net loss | ขาดทุนสุทธิ | Net loss |
| Net gain | กำไรสุทธิ | Net gain |
| Partial return | ได้คืนบางส่วน แต่ยังขาดทุน | Partial return, still a loss |
| House edge | ความได้เปรียบของเจ้ามือ | House edge |
| RTP | อัตราผลตอบแทนตามทฤษฎี (RTP) | Return to player (RTP) |
| Expected value | ค่าคาดหมาย | Expected value |
| Behind the Game | เบื้องหลังเกม | Behind the Game |
| Hypothetical | สถานการณ์สมมติ ไม่ได้อ้างอิงเว็บไซต์จริง | Hypothetical scenario. Not based on a real website. |
| Coming later | จะเพิ่มในภายหลัง | Coming later |
| Get help | ขอความช่วยเหลือ | Get help |

## 14. Storage, privacy, offline, and deployment

### Storage

- The Dexie database is `mindslot888`, version 1, with two tables: `experiments` (`id, createdAt, kind`) and `configs` (`id, createdAt`). An `ExperimentRecord` holds its own summary and note, so there are no separate tables for results or reports.
- A `configs` row is a saved setup: `{ id, name, createdAt, config }`, where `config` is an `ExperimentConfig`. The report page is built from the experiment record.
- Validate records with Zod when they are read. Skip an invalid record and report the count. Do not crash the page.
- Keep migrations in `storage/migrations/`, one per version.
- If IndexedDB is unavailable, the app still runs and shows that history will not be saved.

### Privacy and security

- Make no network request to another origin at runtime. Links that the user clicks are the only exception.
- Render user text as text. Never use `dangerouslySetInnerHTML`.
- Add this policy as a `<meta http-equiv="Content-Security-Policy">` tag in production builds only, because the Vite development server needs inline scripts:

	```text
	default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline';
	img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob:;
	worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'none'
	```

### Offline

Use `vite-plugin-pwa` with `registerType: 'prompt'`. Set `workbox.globPatterns` to `**/*.{js,css,html,svg,woff2,webmanifest}`, because the default list leaves out the fonts. Set the navigation fallback to `index.html`. Show a small "Update available" message, and never reload during a run. After the first visit, every page must work offline.

### GitHub Pages

- Set Vite's `base` to `/mindslot888/`, with an override through the `BASE_PATH` environment variable. Give React Router the same basename from `import.meta.env.BASE_URL`.
- GitHub Pages answers an unknown path with status 404, even when `404.html` loads the app. Link previews in chat apps may then fail. After `vite build`, run `scripts/create-route-pages.ts` to write `dist/<route>/index.html` for every known route, including each `gameId`, `modelId`, `topicId`, and article `slug`.
- Each route page is a copy of `dist/index.html` with its own Thai `<title>`, `description`, `og:title`, `og:description`, `og:type`, and `og:url`. Read the text from the same source as the page titles. Build `og:url` from the `SITE_URL` environment variable, with the default `https://namchokgithub.github.io/mindslot888`. There is no `og:image` yet.
- Also copy `dist/index.html` to `dist/404.html`. It handles `/lab/history/:id` and unknown paths.
- Create `.github/workflows/ci.yml` to run install, lint, type check, tests, and build on pull requests into `release`. A push to `main` runs no workflow.
- Create `.github/workflows/deploy.yml` with the official Pages actions, triggered by a push to the `release` branch. It runs lint, type check, tests, and build before it deploys. A manual run (`workflow_dispatch`) also works only from `release`. The repository owner decides when to update `release`, must enable Pages in the repository settings, and must allow `release` in the `github-pages` environment.
- Cloudflare as a CDN needs a custom domain. Leave it for later and mention it in `README.md`.

## 15. Tests

Test the engine more than the UI. Do not write tests for styling.

| Area | Required tests |
| --- | --- |
| Golden values | Every item in section 8.4 |
| Theory | RTP, standard deviation, and frequencies for every scenario in section 8. Ways add up to the total. |
| Classification | All 343 symbol combinations. All 1,000 draws for each lottery bet type. |
| Determinism | The same configuration gives a deeply equal result. Pausing does not change it. |
| Statistical | With fixed seeds, 1,000,000 trials give an observed RTP within 4 standard errors of the theoretical RTP |
| Balance | Integer results, each stop condition, one trial, a wager equal to the balance, and a wager above the balance |
| Fairness | The gamma function values. Each `fairnessId` gives its expected status at 100,000 trials with the seed `mindslot-demo`, in the table order of section 8.3: `consistent`, `inconsistent`, `payoutMismatch`, `inconsistent`. |
| Worker service | Progress, cancellation, and stale results from an old `runId` |
| Storage | Repository round trip with `fake-indexeddb`, and invalid records |
| Sharing | Encode and decode a configuration. Reject tampered, oversized, and unfair-scenario input. |
| UI | One test each for the net-loss wording on a partial return, the notice on every layout, and the delete confirmation |

Statistical tests use fixed seeds, so they never fail at random. If a fixed seed fails, investigate the engine before you change the seed.

## 16. Build phases

Each phase ends with its checks. The next phase starts only after they pass. During a phase, run only the tests for the code that changed. Run the full checks once at the end.

| Phase | Build | Check |
| --- | --- | --- |
| 1. Foundation and engine | Vite project, TypeScript, theme tokens, shadcn/ui, ESLint boundaries, i18n, routes, layouts, placeholders, and the CI file. The engine in sections 6 to 9. The worker, services, stores, and repositories. Add `node_modules/`, `.pnpm-store/`, `dist/`, `coverage/`, and `*.local` to `.gitignore`, and keep its existing entry. | `lint`, `typecheck`, `test`, and `build` pass, including the engine, service, and storage tests. The benchmark runs. Every route opens. |
| 2. Labs and analysis | Home, lobby, Simulation Lab, Behind the Game, Fairness Lab, long-term, population, and impact | The phase 1 commands still pass. In a browser, single and batch experiments work for both games, a long run can be cancelled, and each analysis page shows results that match the engine tests. |
| 3. Learning, records, and release | Psychology Lab, Knowledge Center, history, reports, sharing, and settings. Offline support, CSP, route pages, the deploy workflow, the accessibility pass, `README.md`, and `AGENTS.md` facts. | Every item in section 17 passes |

## 17. Final acceptance

Check these items in a real browser against the production build (`pnpm build`, then `pnpm preview`). Report the evidence for each one, and report anything you could not check.

- [x] `lint`, `typecheck`, `test`, and `build` pass.
- [x] Every route works at 320, 390, 768, and 1440 px, in Thai and English, in dark and light themes, with no console errors.
- [x] A direct visit to a deep link works. Every known route has its own `index.html` in `dist/` with the correct title and description.
- [x] The slot run with seed `mindslot-demo` in the UI matches section 8.4.
- [x] One million trials finish with a responsive page, and cancel works.
- [x] A partial return is shown as a net loss.
- [x] All four fairness scenarios show the expected status from section 15 with the seed `mindslot-demo`, and the limitation text. Other seeds give `unusual` for the fair game about 1% to 2% of the time.
- [x] The default impact inputs give the values in section 11.8.
- [x] Every page opens offline after the first visit.
- [x] The network log shows no request to another origin, and there are no CSP violations.
- [x] Reduced motion removes movement. Keyboard-only use can complete an experiment.
- [x] `src/`, `public/`, and `dist/` contain no image files except the solid-color SVG icon.
- [x] A search of the source and the UI finds no real operator name, deposit, withdraw, or login element. The fictional teaching example in the advertising lesson is the only exception.

### Status on 2026-12-30

All three phases are built. All items passed locally on this date against the production build, before the app was split into the play site and the lab. After the split, these checks passed again: lint, type check, tests, build, the main routes at 320 px in both languages, eight main pages at 390, 768, and 1440 px in Thai, and a slot round played offline. The lab experiments, the light theme, and full keyboard-only use were not checked again.

### Open items

Before the first deployment:

- **CI and deploy workflows.** Earlier CI runs failed at "Setup pnpm" because the pnpm version was set twice. The workflows now read it from `packageManager` in `package.json`. Confirm that the next CI run on GitHub passes.
- **GitHub Pages.** The owner must enable Pages with GitHub Actions as the source, allow the `release` branch in the `github-pages` environment, push `release`, and check the live site.
- **Human review.** A person must review the Thai text in the Psychology Lab and on the help pages, and confirm the current hours of hotline 1323.
- **Real phones.** The layout was checked only in an emulated viewport.

Differences from this specification:

- **Unused package (section 4).** `@pixi/react` is installed but not used, because the scenes use PixiJS directly.
- **Stale worker results (section 15).** The service test covers stale updates in the store, but not a late result from the worker.

## 18. Conflicts resolved in this file

| Topic | Source documents say | This file uses |
| --- | --- | --- |
| Hosting | The stack document says GitHub Pages. The architecture document says Cloudflare Pages. | GitHub Pages. The owner confirmed this. |
| Scope | Priorities are defined but not assigned to features | All 13 areas with two games. The owner confirmed this. |
| Dice and Roulette | An MVP research priority in one document and future work in two | Later work |
| Play site | The vision and scope documents exclude bonuses, streaks, and celebrations | The play site copies them from real sites with virtual credits and a permanent notice. The owner decided this. |
| Themes | Light and dark are required, but only a dark palette exists | A derived light palette. The owner confirmed this. |
| Translations | `public/locales/` | `src/app/i18n/`, so that missing keys fail the build and the text works offline |
| Folders | No folder for the home page, Psychology Lab, population simulation, or reports | Added in section 5 |
| Stored results and reports | Separate tables | Stored inside each experiment record |
| Export and import | CSV, JSON, and image export, and data import | Left out of this build. The owner decided this. |
| Fonts | Not specified | Kanit and Sarabun, self-hosted |
| Game odds | Not specified | Invented teaching values in section 8 |
| Rive, Lottie, WebAssembly, OPFS | Optional | Not used |
