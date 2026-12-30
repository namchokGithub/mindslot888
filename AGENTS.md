Shared instructions for AI coding agents working in this repository, regardless of the model or tool being used.

## AGENTS.md Maintenance

- On initialization, inspect the repository, README, dependency manifests, lockfiles, configuration files, and relevant documentation.
- Populate project-specific sections using verified information. Replace placeholders and omit categories that do not apply.
- Distinguish existing implementation from planned features. Never invent files, dependencies, commands, or policies.
- Keep project context concise and update it when relevant facts change, within the approved scope.
- Preserve shared rules and existing user-defined policies. Obtain explicit approval before changing behavioral, testing, or approval policies.
- Report unresolved information rather than guessing.

## Project Summary

- **Project:** MindsLot888
- **Description:** A free, local-first educational web app that shows how online gambling works through experiments with virtual credits. It is not a gambling platform and never handles real money.
- **Status:** Implemented across all three build phases (foundation and pure engine, simulation and analysis labs, psychology/knowledge/history/settings, PWA offline support, CSP, and GitHub Pages build/deploy). Not deployed yet. `CONTEXT.md` section 17 lists the open items.
- **Core Features:** Casino-style play site at `/` (Slot and Lottery), and MindsLot Lab at `/lab` with the Simulation Lab, Behind the Game, Fairness Lab, long-term and population simulation, financial and time impact, Psychology Lab, Knowledge Center, reports and sharing, and local data management.
- **Requirements:** `CONTEXT.md` is the build specification. `docs/documents/` holds the source documents. If they disagree, follow `CONTEXT.md`.
- **Plan:** `CONTEXT.md` section 16 (three build phases) and section 17 (final acceptance). `BUILD_PROMPTS.md` holds the prompt for each phase.

## Tech Stack

Installed and configured per `CONTEXT.md` section 4.

- **Language:** TypeScript 6.0 (`~6.0.3`) in strict mode. Do not upgrade to 7 while `typescript-eslint` requires a version below 6.1.
- **Framework & Runtime:** React 19 single-page application, React Router 8
- **UI & Styling:** Tailwind CSS 4, shadcn/ui on Radix, Lucide, `motion` for the page fade
- **Simulation Rendering & Charts:** PixiJS 8 (used directly, `@pixi/react` is installed but unused), GSAP, Apache ECharts (`echarts/core`)
- **Simulation Engine:** Pure TypeScript with `seedrandom`, `simple-statistics`, and `decimal.js`, run in a Web Worker through Comlink
- **State Management & Validation:** Zustand, Zod 4 (`jitless: true`)
- **Database & Storage:** IndexedDB through Dexie, and `localStorage` for preferences. No backend.
- **Internationalization:** i18next with Thai (default) and English. Page text is in `src/app/i18n/`, split by feature, and is read with `getMessages()`. A missing translation fails the type check.
- **Testing:** Vitest 5, React Testing Library, `fake-indexeddb`
- **Build Tools:** Vite 8, `vite-plugin-pwa`, `scripts/create-route-pages.ts`
- **Package Manager:** pnpm
- **Deployment:** GitHub Pages at `/mindslot888/`, with GitHub Actions

## Commands

```text
pnpm install      # Install dependencies
pnpm dev          # Run locally
pnpm build        # Type-check, build, and generate static route pages
pnpm preview      # Serve the production build
pnpm typecheck    # Check app and pure engine types
pnpm test         # Run tests
pnpm bench        # Run engine benchmarks
pnpm lint         # Lint and enforce folder boundaries
pnpm format       # Format code
```

A push to the `release` branch deploys the site. Only the repository owner updates that branch.

- Use existing project scripts, tooling, package manager, and lockfile conventions.
- Respect project-specific testing and command restrictions.
- Do not deploy, publish, or run destructive commands without explicit approval, subject to the stricter Git Rules below.

## Project Structure

```text
mindslot888/
  CONTEXT.md          # Full build specification
  BUILD_PROMPTS.md    # One prompt per build phase
  AGENTS.md           # Shared rules for AI coding agents
  README.md           # Project overview and commands
  docs/documents/     # Source documents (vision, scope, design, architecture)
  public/             # PWA icon, and the artwork in images/artwork/
  scripts/            # Static route page generator for GitHub Pages
  src/
    app/              # Routes, layouts, providers, translations
    features/         # One folder per feature area
    engine/           # Pure simulation engine, no browser or UI imports
    rendering/        # PixiJS scenes and GSAP animations
    services/         # Coordinates engine, worker, and storage
    workers/          # Simulation worker and client
    stores/           # Zustand stores
    storage/          # Dexie database, repositories, migrations
    shared/           # Shared components, hooks, schemas, constants, utils
    styles/           # Global styles and design tokens
  tests/              # Engine, service, storage, UI, and benchmark tests
```

`docs/documents/image-concept/` holds layout references from real sites. Git ignores it. Do not copy its branding or artwork.

## Architecture Rules

- Follow existing architecture, naming conventions, and established project patterns.
- Maintain separation of concerns, clear module boundaries, and appropriate dependency direction.
- Keep business logic independent of presentation and infrastructure where appropriate.
- Prefer simple, maintainable solutions over unnecessary abstractions.
- Reuse existing components, modules, and utilities before creating new ones.
- Keep related functionality together and create directories only when needed.
- Avoid circular dependencies and unnecessary coupling.
- Preserve backward compatibility unless explicitly required otherwise.
- Obtain approval before introducing new architectural patterns or performing major refactoring.
- Document significant architectural decisions and their trade-offs.

### Project-Specific Rules

`CONTEXT.md` sections 2, 5, and 7 hold the full rules. These matter most:

- Never add real money, accounts, deposit or withdraw buttons, gambling links, or betting strategies.
- The play site (`/`) may use bonuses, streaks, simulated winners, celebrations, and autoplay, because the owner decided that it copies real sites. The lab (`/lab`) never uses them. Keep the educational notice on screen on both.
- In the lab, always show results as net amounts. On the play site, show the net result under the payout. A partial return is a loss.
- Never change outcomes secretly or based on user behavior. Unfair scenarios exist only in the Fairness Lab, are labelled hypothetical, and are revealed after the run.
- Keep `engine/` free of React, PixiJS, Zustand, Dexie, and browser APIs. Other folders import it only through `engine/index.ts`.
- Calculate the outcome before any animation starts. Rendering never affects a result.
- The same configuration, seed, and engine version must give the same result. Increase the engine or model version when a result changes.
- Store virtual money as integer minor units.
- Features reach IndexedDB only through services.
- Use only the artwork that the owner provides (`docs/ARTWORK.md`). Do not generate or download other pictures.

## Working Conventions

- Inspect relevant code and documentation before proposing changes.
- Think independently, identify risks, and explain significant assumptions and trade-offs.
- Small, low-risk changes with an obvious fix (for example cosmetic UI tweaks, typo fixes, or a local change in one or two files) may be made without prior approval; report them in the completion summary.
- For anything larger or riskier — multi-module changes, architectural or behavioral changes, native input/focus/IME logic, dependency additions, or policy changes — present the proposed scope and wait for explicit approval before making changes.
- Read-only inspection and analysis may be performed to prepare a recommendation.
- Once a scope is approved, proceed within that scope without requesting repeated approval.
- Ask before expanding scope or taking consequential actions not already approved, including destructive operations, dependency additions, and changes to external services or data outside the workspace.
- Ask for clarification when requirements, authority, access, or consequences are unclear. Do not force workarounds that change the requested outcome.
- Seek collaboration when it materially improves confidence.
- Prefer evidence and verification over assumptions. Acknowledge mistakes concisely and focus on resolving them.

## Scope Control

- Implement only what is required by the approved task.
- Prefer the smallest change that fully solves the problem, without sacrificing correctness or maintainability.
- Address root causes rather than hiding symptoms.
- Avoid unrelated refactoring, formatting, speculative features, and unnecessary restructuring.
- Preserve existing functionality and unrelated user changes.
- Report unrelated issues separately instead of fixing them without approval.

## Dependency Rules

- Verify installed dependencies against project manifests and lockfiles before use. Do not assume planned dependencies are installed.
- Prefer native APIs or existing dependencies when equally effective.
- Prefer established, well-maintained libraries over complex custom implementations; do not minimize dependency count at the expense of quality.
- Evaluate new dependencies based on security, maintainability, performance, bundle size where relevant, compatibility, and development cost.
- Explain benefits and trade-offs and obtain approval before adding or installing new dependencies.

## Security & Data Safety

- Never expose secrets, credentials, or sensitive data in code, logs, or responses.
- Do not hardcode credentials or bypass authentication and authorization checks.
- Validate untrusted input at appropriate boundaries.
- Do not access or modify production data without explicit approval.
- Avoid destructive operations and unsafe workarounds. Report security risks discovered during work.

## Agent & Skill Usage

- Use relevant available skills when applicable; avoid loading unrelated skills unnecessarily.
- All skills, plugins, playbooks, and subagents must respect this repository's instructions and approved scope.
- Do not bypass approval, testing, dependency, Git, security, or deployment policies.
- Avoid combining overlapping workflow orchestrators unless explicitly requested.
- Delegate independent tasks to subagents when beneficial; avoid unnecessary delegation for simple tasks.
- Give subagents clear scope, relevant context, and applicable project rules.
- Subagents may execute delegated work within the parent's approved scope without requesting separate approval.
- Escalate scope changes and unresolved risks to the parent.
- Verify subagent results before integrating changes.
- The parent agent is responsible for the final result.

## Testing & Verification

- Follow the project-specific testing policy and command restrictions.
- Test only what is necessary based on the scope and impact of the changes.
- Prioritize testing business logic, critical functionality, and affected behavior.
- Do not add or run automated tests for UI-only changes, such as styling, layout, or cosmetic adjustments.
- Run only relevant tests covering modified code and affected functionality.
- Do not run the full test suite unless changes have widespread impact or the user explicitly requests it.
- Run linting, type checking, and builds only when relevant to the changes.
- Do not weaken or remove tests merely to make changes pass.
- Never claim successful verification without evidence.
- Report failed, skipped, or unavailable checks with reasons.

### Project Testing Policy

- `CONTEXT.md` section 15 lists the planned tests. Sending a prompt from `BUILD_PROMPTS.md` approves those tests for that phase. Outside those phases, the approval rule below still applies.
- Prioritize the engine: golden values, theoretical values, determinism, and statistical checks.
- Use fixed seeds in statistical tests. If one fails, investigate the engine before you change the seed.

Until a testing policy is established, ask before adding or updating automated tests or running tests that may affect external systems or data. Use safe, permitted local validation where available.

## Documentation & Progress Tracking

- Keep affected documentation consistent with implementation when behavior, interfaces, architecture, or configuration changes.
- Follow existing progress tracking and completion-log conventions, if applicable.
- Do not create unnecessary documentation files or invent progress tracking requirements.

### Project Documentation Policy

- Update `CONTEXT.md` when an approved change alters behavior, game odds, types, or architecture.
- Mark planned items as planned in this file until the code exists.
- Write repository documentation in English. The source documents in `docs/documents/` may stay in Thai.

## Git Rules

- Preserve existing staged, unstaged, and untracked user changes. Do not stage unrelated changes.
- Never run `git commit` unless explicitly requested.
- Never run `git push` (including branches, tags, and force pushes) or create remote releases. Provide the exact command or instructions for the user instead.
- Do not rewrite Git history or perform destructive Git operations without explicit approval.
- Never add AI or agent attribution to commits, tags, pull requests, or release notes (including `Co-Authored-By` trailers or generated-by notices).
- Never create, merge, or publish pull requests without explicit approval.

### Commit Message

- Use Conventional Commits: `<type>(<scope>): <summary>` (omit scope when not identifiable).
- Include a ticket reference when applicable, following the project's convention. Do not invent ticket references.
- Keep the subject line within 100 characters.
- Describe the actual purpose and impact of the change, not incidental syntax or whitespace noise. Use an appropriate type for intentionally formatting-only changes.
- When asked to generate a message for an upcoming commit, inspect Git status first. If staged changes exist, use only staged changes; otherwise inspect relevant unstaged changes and new files. Never mix staged and unstaged changes for a staged commit message.
- When suggesting a message at task completion, describe only changes made for the current task, excluding unrelated user changes, regardless of staging state.

Example: `fix(sync): preserve local drafts until remote writes succeed`

## Task Completion

After completing an implementation task:

- Summarize what changed and list important files affected.
- Report verification results, including failed or skipped checks and reasons.
- Mention unresolved issues, limitations, follow-up work, and significant assumptions or decisions.
- Suggest one concise Git commit message when code or other repository changes were made, following Git Rules. Do not commit automatically.

Subagents must report their results to the parent agent without suggesting a Git commit message.

The parent agent is responsible for reviewing the combined changes and providing the final summary, verification results, and suggested commit message.
