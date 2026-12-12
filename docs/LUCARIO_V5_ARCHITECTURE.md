# Lucario V5 — architecture and baseline inventory

Status: Phase A checkpoint, based on `7f545de88e913ee95cccea192461ad846c71771e`.

## Protected baseline

- Repository: `GracianB/yoga-instructor`.
- Lotus V4 acceptance checkpoint: `7f545de88e913ee95cccea192461ad846c71771e`.
- Work branch: `codex/lucario-v5` (created from that exact commit).
- The checkpoint branch and PR #224 are not modified by this work. No merge or production deployment is authorized.
- Existing Lotus V4 desktop, tablet and mobile evidence is kept locally in `lotus-v4-evidence/`; it remains untracked and is not included in product commits.

## Product inventory: what is already present

| Area | Existing implementation | V5 direction |
| --- | --- | --- |
| Public portfolio and entry experience | `index.html`, `main.js`, `i18n.js`; Spanish/English UI, theme, visitor journey and public class showcases | Keep as the public discovery surface; do not turn it into a second dashboard. Add only links into the working studio where appropriate. |
| Standalone instructor workspace | `studio/index.html`, `studio/app.js`, `studio/styles.css`; local sequence canvas, pose selection, save/duplicate, import/export, dark/light theme, ES/EN and service worker | Make this the professional work surface. Extend progressively and preserve existing identifiers, storage and offline shell. |
| Lotus V3 class editor | `studio/lotus-v3.js`; class list, create/load/duplicate/delete, editable sequence and teaching presentation; IndexedDB `yoga-studio-v3` v1 (`classes`) | Retain its class schema and interactions; V5 improvements should be additive adapters/migrations with rollback. |
| Lotus V4 planner | `studio/lotus-v4.js` plus V4 styles; phases, planner preferences, templates, totals and immersive presentation; localStorage key `lotus-v4-planner-meta` | Promote rule-based analysis into a pure module with explicit, explainable outputs; preserve the V4 metadata key and UI entry points. |
| Standalone app sequence store | `studio/app.js`; IndexedDB `yoga-studio` v2 (`sequences`), with localStorage fallback `yoga-sequence` | Treat as a separate legacy store. Define an explicit import/migration path; never merge or rename the databases implicitly. |
| Asana learning and reference | `studio-asana-library.js`, `asana-library.js`, curriculum/options/safety modules, anatomy-lab files and extensive tests | Audit sourced content and current data shape before adding fields. Reuse verified pose IDs and labels; make favorites/collections additive. |
| Guided practice, movement and anatomy | Flow engine/session modules, live practice, movement journeys, anatomy lab, guardian and Nila modules | Reuse current engines. Avoid cloning their playback, timer, pose-rendering or anatomy responsibilities into Studio V5. |
| Breathing and meditation | Main site and standalone modules for breath guidance, articulation, atmospheres, meditation and sound | Create a focused Breathing Room entry point around existing engines; keep silent mode and reduced-motion behavior. |
| Learning | Existing learning grid and teaching/experience content in the main app; local exercises | Evolve into progressive modules and locally stored completion only after a stable lesson contract is defined. Not an official certification. |
| Internationalization | Main surface currently supports ES/EN through `i18n.js` + `main.js`; studio independently has an ES/EN toggle and inline strings | Centralize shared message lookup in an additive layer; migrate one Studio surface at a time and add Italian without deleting existing copy. Language changes must be presentation-only. |
| Offline and installability | `studio/sw.js`, manifest and app shell; cache-first with network fill and index fallback | Add versioned cache contract, offline tests and portable backup envelope. Preserve existing service-worker update semantics until tested. |
| Tests and quality | Large Node contract suite, browser suites, audits, build and Lotus V4 three-viewport suite | Keep existing checks intact; add V5 journey tests at the domain and browser boundaries. Do not replace real persistence with mocks in critical journeys. |

## Data ownership and compatibility constraints

1. `yoga-studio` and `yoga-studio-v3` are distinct IndexedDB databases with different record shapes. V5 must read both without assuming they are interchangeable.
2. Lotus V4 planner metadata is outside IndexedDB. Continue to namespace and version future metadata; old data must remain readable.
3. Before any new consolidated library is introduced, define an export/import envelope and an idempotent, reversible migration. Keep the source records until explicit user confirmation and successful verification.
4. Existing pose IDs are the stable join key. Display names, language, and presentation labels are not identities.
5. Session/UI state should remain separate from authored class records. Live progress should use a versioned snapshot and must not overwrite an instructor's saved sequence.
6. User notes, preferences, class content and progress remain local. No new network/API dependency is needed for the planned rules engine or builder.

## Proposed V5 seams

- `studio/v5/domain/sequence-analysis.mjs`: pure deterministic analysis over normalized pose records and phase metadata. Returns findings, evidence inputs, alternatives, caveats, and user-editable suggestions; no DOM, storage, network, or medical claims.
- `studio/v5/domain/class-builder.js`: deterministic template/rule selection from declared constraints. Returns a proposal plus reasons and exclusions; instructor explicitly applies it.
- `studio/v5/data/class-repository.js`: compatibility facade over current stores. Read paths first; writes must specify target store and schema. Migration is a separate explicit operation.
- `studio/v5/i18n/`: catalog and lookup contract, with fallback order `requested locale → English → key`; HTML insertion remains text-only except narrowly reviewed trusted markup.
- `studio/v5/live/session-snapshot.js`: versioned snapshot adapter for position, remaining time and pause status. Restore is opt-in and should not start audio automatically.
- `studio/v5/integrations/nexus-contract.md`: documentation only. No NEXUS/CORTEX service calls, secrets, or permissions in this phase.

These are proposed boundaries, not claims that the modules already exist. Build them only when their owning phase starts.

## Phase checkpoints

| Phase | Checkpoint outcome | Exit evidence |
| --- | --- | --- |
| A — Inventory and protection | This document; independent branch at the accepted Lotus V4 commit; legacy stores and entry points mapped | Baseline SHA, clean tracked tree before edits, current full quality and browser reports linked in the phase log |
| B — Studio and sequence analysis | **In progress.** First vertical slice: a pure explainable sequence analysis panel is integrated into the existing Lotus V4 planner; phase tags persist in namespaced V4 metadata. | Pure domain tests pass locally. Full save/edit/reorder/reload and cross-browser checks are pending the branch CI run. |
| C — Builder and Atlas | **In progress.** Local constraint-driven editable proposals and Atlas search, family filtering, favourites and saved local collections use the current catalog and stable pose IDs. | Deterministic builder matrix; real browser create/apply/reload and Atlas search/favourites/collection paths; no external AI/API |
| D — Live and breathing | Readable live controls and resumable snapshot; breathing room reuses current breathing engine | Keyboard/touch, interruption/reload, reduced-motion and silent-mode browser paths |
| E — Academy and command center | Locally grounded progress and instructor activity view; learning progress stays local | Metrics derived from stored records only; completion persistence and empty-state checks |
| F — i18n, accessibility and offline | ES/EN/IT across committed V5 surfaces; offline/backup/recovery behavior verified | Locale-switch state preservation; axe/manual checks; offline install/reload/export/import and SW update checks |
| G — Acceptance and handoff | End-to-end matrix, docs, screenshots, rollback and handoff | Chromium/Firefox/WebKit and desktop/laptop/tablet/mobile evidence; READY only if critical journeys pass |

## Phase A decision log

- **A-001 — Keep Lotus V4 checkpoint immutable.** Work begins on `codex/lucario-v5`, created at the exact accepted SHA. The Lotus PR branch is not checked out or rewritten.
- **A-002 — Do not consolidate databases during V5 foundation.** Two stores have different owners and schemas; read compatibility is safer than an eager migration.
- **A-003 — Build shared logic as pure modules.** Analysis and class proposals should be deterministic and explainable, while UI adapters preserve the existing app surfaces.
- **A-004 — Deliver in vertical checkpoints.** The V5 request is much larger than one safe change. Each phase should be independently testable and committed; no phase may be reported complete based only on documentation.
- **A-005 — Medical boundary.** Intensity, balance and transition results are planning heuristics with disclosed inputs; they do not assess injury risk, diagnose, or guarantee suitability.
- **C-001 — Builder proposals remain explicit drafts.** The deterministic local builder uses the existing pose catalog; changing any builder input invalidates the prior draft. Applying it is a separate human action, and instructor preferences are copied into a reviewable note rather than applied as logic.
- **C-002 — Atlas personalization is additive local metadata.** Favourites and collections use `lucario-v5-asana-favorites` and `lucario-v5-asana-collections`; no class database schema or existing sequence record changes.

## Rollback

Each phase is committed separately on `codex/lucario-v5`. To revert a phase, revert that phase commit only. Do not reset or rewrite the accepted Lotus V4 commit. Any future data migration must retain source data and include a verified export/restore path before enabling writes to a new schema.


Phase A verification: the parent commit is the Lotus V4 acceptance SHA. The full Yoga Quality run passed Node tests/build, Chromium and Firefox shards, WebKit shards, and the quality gate: https://github.com/GracianB/yoga-instructor/actions/runs/48978818954. Focused Lotus V4 desktop/tablet/mobile evidence passed: https://github.com/GracianB/yoga-instructor/actions/runs/48978818863. Local Node is available (
ode v24.24.0); npm and 
ode_modules are not installed in this workstation environment, so local package-script execution is unavailable. CI remains the authoritative baseline.
