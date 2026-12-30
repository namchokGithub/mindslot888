# MindsLot888 build prompts

**Status:** All three phases are finished. The open items are in `CONTEXT.md` section 17. Keep this file as a record.

Three prompts build the system that `CONTEXT.md` describes. Run them in order.

1. Start a new session at the repository root and paste the prompt for the phase.
2. When the phase ends, read the report and try the app.
3. Commit the work yourself. The commit is your restore point, because the agent does not commit.
4. Start a new session for the next phase.

Sending a prompt approves the dependencies in `CONTEXT.md` section 4 and the automated tests in section 15.

## Phase 1: foundation and engine

```text
Read AGENTS.md and CONTEXT.md in full. Build phase 1 from CONTEXT.md section 16 only.

Order:
1. Set up the project, theme tokens, translations, layouts, routes, and placeholders.
   Register every route now. Routes for later phases show one shared temporary page.
2. Write the domain types from section 6. Then build the engine, and the storage, in parallel
   with subagents if you have them. They touch separate folders.
3. Build the worker, services, and stores on top.

Do not build feature pages yet. Do not commit, push, or deploy.
Run the phase 1 checks once at the end and fix failures. Report each check with its evidence,
the choices you made where CONTEXT.md gave no answer, and anything left unfinished.
```

**Look at before you commit:** the golden value tests pass. Every later page depends on these numbers.

## Phase 2: labs and analysis

```text
Read AGENTS.md and CONTEXT.md in full. Phase 1 is finished. Build phase 2 from CONTEXT.md
section 16 only.

Order:
1. Run the tests once to confirm that phase 1 works. Stop and report if they fail.
2. Build the shared parts first: the Chart component, result summary, scenario picker,
   and run controls.
3. Build the pages in parallel with subagents if you have them. Each one owns one folder
   in src/features/ and its own translation files. Only you edit shared files.

Reuse the phase 1 services. Do not calculate statistics in components.
Do not commit, push, or deploy.
Run the phase 2 checks once at the end, in a real browser, and fix failures. Report each check
with its evidence, the choices you made, and anything left unfinished.
```

**Look at before you commit:** run a Slot and a Lottery experiment on a phone-sized screen. Check that a partial return is shown as a net loss.

## Phase 3: learning, records, and release

```text
Read AGENTS.md and CONTEXT.md in full. Phases 1 and 2 are finished. Build phase 3 from
CONTEXT.md section 16 only.

Order:
1. Run the tests once to confirm that the earlier phases work. Stop and report if they fail.
2. Build the Psychology Lab, the Knowledge Center, and history with reports, sharing, and
   settings. Use parallel subagents if you have them, with one feature folder each.
3. Remove the shared temporary page. Then add offline support, the CSP, route pages,
   and the deploy workflow.
4. Update README.md and the project sections of AGENTS.md to match the finished code.

Do not commit, push, or deploy.
Check every item in section 17 against the production build and fix failures. Report each item
with its evidence, and list anything you could not check.
```

**Look at before you publish:** a person must review the Thai text in the Psychology Lab and on the help pages. Confirm the current hours of hotline 1323.

## If a phase stops early

Paste this prompt into a new session:

```text
Read AGENTS.md and CONTEXT.md in full. Phase <number> from CONTEXT.md section 16 is partly
built. Compare the working tree with that phase, list what is missing or failing, and finish it.
Do not rebuild parts that work. Do not commit, push, or deploy. Run the phase checks and report
each one with its evidence.
```
