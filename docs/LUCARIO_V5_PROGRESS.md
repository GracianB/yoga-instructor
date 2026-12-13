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

## Checkpoint D — Builder, Atlas and live-teaching extension

- The local builder supports the six requested duration choices (15, 30, 45, 60, 75 and 90 minutes), distinct deterministic style order/weights, all five new teaching phases and exact five-second duration arithmetic. It uses only the six pose IDs present in the actual Studio catalog; repeated IDs are used only when a longer class needs additional segments. This is a material catalog limit, not a claim that the wider site library is connected.
- Proposal comparison shows counts, distinct pose IDs and time by phase for two styles. It does not choose a winner. Individual time edits remain editable; the planner summary now distinguishes target time from the actual edited total.
- V4 continues to recognize the existing `Equilibrio` and `Relajación` phase metadata alongside the new `Progresión` and `Recuperación` phases. No phase-schema migration was introduced.
- The Atlas can compare two existing catalog records and add the selected poses to the current editor sequence. It does not create new pose descriptions or traditional names.
- Live Instructor uses a detached copy of the sequence, a per-pose countdown, elapsed session time, next-pose cue, private notes, optional transition chime, pause/resume, previous/next and ±30-second adjustment. Interruption state is kept in `sessionStorage` and can be resumed or discarded; it does not persist live timer changes into either saved class store.
- The editor has bounded in-memory undo/redo for sequence edits. Routine edits now synchronize both existing IndexedDB class stores through the existing Lotus V3 save adapter; neither database version or store schema changed.
- Language selection now cycles ES/EN/IT and persists the selection without resetting the class. The Studio shell, planner, Atlas controls and live mode have localized Italian UI. Individual asana names/cues fall back to their existing English text where no Italian catalog content exists; the wider legacy learning and breathing content has not been fully translated.
- Browser regressions cover Atlas compare/add, editor undo/redo and live-mode interruption recovery in addition to the prior Builder and persistence flow. These browser scenarios still require the PR CI matrix before they can be counted as verified.

## Remaining work and acceptance limits

Lucario V5 is not yet a complete instructor product. The connected constructor catalog remains six asanas; partial phase regeneration, richer transition/material data, a sequenced Academy with persistent learning progress, activity-based Command Center statistics, and broader Italian translation of legacy learning/breathing content are not implemented in this slice. Existing guided breathing, learning exercises, saved classes, import/export and offline shell remain the legacy experiences; they have not been expanded into new subsystems.

Local validation is constrained by this machine's missing npm dependencies and the connected browser relay being offline. Do not treat the current local browser timeout as a pass. Require the complete CI workflow—including the new Playwright cases in Chromium, Firefox and WebKit—and inspect its captured desktop/tablet/mobile evidence before marking this checkpoint accepted. Do not merge or deploy as part of this work.

