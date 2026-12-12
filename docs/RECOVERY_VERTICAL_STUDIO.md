# Lotus V4 · The Living Studio

Lotus V4 is an additive layer in the recovered Studio editor. The original editor remains the source of sequence items, ordering, and sequence persistence; V4 adds planning metadata and instructor presentation without changing the existing sequence schema.

## Compatibility and persistence

- The editor continues to store its active sequence in the existing `yoga-studio` IndexedDB database.
- Lotus V3 retains its separate `yoga-studio-v3` class database and lifecycle.
- Lotus V4 stores only planning preferences in the namespaced `lotus-v4-planner-meta` local-storage key.
- Reordering remains owned by the original editor's move controls and drag-and-drop behavior. The V4 browser test exercises the move control and checks order after reload.
- The planner mounts when the editor opens normally at `studio/index.html?view=editor`; tests do not force the hidden editor visible.

## Verification

Run the repository checks through `npm ci`, `npm run quality`, `npm run build`, and `npm run test:browser`. Lotus V4 also has its focused Chromium matrix at desktop, tablet, and mobile viewports. CI uploads the three viewport captures and Playwright reports as workflow artifacts.
