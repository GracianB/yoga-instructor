# Lucario V5 progress

## Checkpoint A — inventory and isolation

- Commit: `439aab2` (`docs: inventory Lucario V5 architecture and protect Lotus checkpoint`).
- Branch: `codex/lucario-v5`, created from the accepted Lotus V4 commit `7f545de88e913ee95cccea192461ad846c71771e`.
- Lotus V4 base and PR #224 were not modified; no merge or deployment occurred.
- The repository inventory and the two separate IndexedDB schemas are documented in [LUCARIO_V5_ARCHITECTURE.md](LUCARIO_V5_ARCHITECTURE.md).

## Checkpoint B — Flow Engine first slice

Implementation started on this branch. Current work adds:

- Pure, deterministic `analyzeSequence()` rules in `studio/v5/domain/sequence-analysis.mjs`.
- A Flow Engine panel embedded in the Lotus V4 planner with total time, marked side balance, movement-family variety, family changes, recovery time, phase distribution and an estimated effort rhythm.
- Decision prompts that show what was detected, the recorded inputs, alternatives, trade-offs and intended outcome. Recommendations are prompts; the instructor retains control.
- Phase metadata stored in the existing namespaced Lotus V4 local-storage record and associated with pose IDs so it can follow ordinary reordering.
- The new stylesheet and module are included in the Studio service-worker cache for offline access.
- Node tests for empty input, phase/side/family calculations, recommendation evidence/trade-offs and bounded normalization.

## Checkpoint C — Smart Class Builder and Asana Atlas (in progress)

- The builder now creates deterministic local proposals from duration, level context, style, goal, intensity, available props, instructor preference and excluded pose IDs.
- Proposals are editable before a deliberate apply action. Any changed builder input invalidates the proposal until a new one is generated. Applying writes through existing Lotus editor interactions and stores preference text as an instructor note.
- The Atlas now supports text search, family filter, local favourites and named local collections. It uses existing pose IDs and descriptions; no new traditional names or therapeutic claims were added.
- Favourites and collections use two separate versioned-purpose local-storage keys. They do not write into either class IndexedDB store.
- Browser coverage now includes builder edit/apply/reload and Atlas search/favourite/collection/reload/language switch. CI result pending for the newest branch head.

### Precision fix — Builder duration and Lotus V4

- Cross-browser integration exposed a real adapter defect: the Studio stores the canonical seconds in each `.duration` input, while the V4 planner and instructor-mode timer were reading `data-duration`/`[data-duration]` and silently falling back to 60 seconds per pose. A valid 1,500-second class therefore appeared as 3 minutes in V4 although the editor contained 25 minutes.
- Updated V4 planning and instructor-mode reads to prefer the existing `.duration` field, preserving the existing IndexedDB record and Lotus V4 metadata schema.
- Expanded the builder browser scenario to inspect all three applied durations and their 1,500-second sum, then save, reload, and confirm the same per-pose values and 25-minute totals in both V4 and the original editor.
- The first correction exposed a separate persistence race: the Builder applied valid in-memory values, but invoked the editor's asynchronous save by synthetic click and relied on an 80 ms delay; the test's repeated “Saved” message could also predate its save click. Browser runs observed `[300, 600, 600]` before reload but `[30, 30, 600]` after reload.
- The remaining reload defect was not a late write to the V4 store. Lotus V3 independently restored the active class from `yoga-studio-v3` on startup, while the Builder had only updated `yoga-studio` / `sequences`. Its legacy restore path rebuilt poses through library clicks (which create default durations) and then changed only the visible inputs. The V3 class record therefore remained the older sequence, and the next reload restored it.
- Kept both existing IndexedDB schemas. Lotus V3 class loading now uses the canonical editor replacement adapter, avoiding intermediate click writes. The Builder also saves its applied sequence back to the currently active V3 class through the existing class-save path. The current record in each store must now contain the same pose IDs and durations before and after reload.
- Browser coverage reads both existing IndexedDB records before and after reload, verifies every duration and the 1,500-second sum, checks both visible totals, and captures the recovered editor in CI artifacts. Diagnostic runs: `48988743993`, `48990647173`, `49010449339`, `49012638245`, and `49014906354`. Cross-browser rerun is pending.

### Verification so far

- `node --test tests/sequence-analysis-v5.test.mjs tests/studio-v3-contract.test.mjs`: 9 passed.
- `node --test tests/sequence-analysis-v5.test.mjs tests/class-builder-v5.test.mjs tests/studio-v3-contract.test.mjs`: 13 passed.
- `node --check` passed for the touched JavaScript modules; `git diff --check` passed.
- `node tools/syntax.mjs`: passed.
- `node tools/yoga-audit.mjs`: passed.
- `node tools/build.mjs`: completed and reported `Pages artifact ready`.
- `node tools/release-audit.mjs` cannot run locally because this environment has no npm and no installed `postcss`; no package installation was attempted. The CI job runs `npm ci` and will provide the full result.
- Local browser inspection confirmed the editor loads, adding a pose updates the Flow Engine panel, and the panel shows its duration finding and trade-offs. A follow-up visual inspection was interrupted and is not counted as complete.
- Full PR checks, the strengthened browser scenario and the final visual evidence are pending.

## Remaining work

Lucario V5 is not complete. Smart Class Builder, Atlas search/favorites/collections, persistent editor history and undo/redo, resumable Live Mode, a focused Breathing Room entry point, Academy progress, data-grounded Command Center, centralized ES/EN/IT strings, offline/backup recovery, accessibility review, and the end-to-end browser matrix remain in their planned phases. Do not mark the product ready for human acceptance until Phase G passes.

