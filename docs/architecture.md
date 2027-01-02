# Tomoni architecture

## Rendering and navigation

`src/App.tsx` mounts React, owns the selected view and active entry, and coordinates saving, editing and opening. The app keeps the same document open while switching between diary, calendar, capsules and bookmarks. `components/layout/Navigation.tsx` renders navigation. Each feature owns its screens and specialized UI. Common illustrations and stationery live under `components/common/`.

## Journal lifecycle

1. The auth feature calls `services/auth.ts` for local accounts. Demo sessions use a separate journal. The account key remains in memory.
2. `hooks/useJournal.ts` calls `services/journal.ts` to load or save entries in IndexedDB. Account journals use the existing storage helpers in `services/storage.ts`. Do not change storage keys or record formats without migration tests.
3. `utils/filterEntries.ts` selects entries for the current page, search, mood and capsule status. Pending letters are excluded from text and mood searches.
4. The editor modifies a draft. `hooks/useCapture.ts` handles recordings and attachments. `constants/limits.ts` defines size limits, recording length and default unlock timing.
5. The capsule feature renders sealed, ready and opened states. The device clock controls availability. The opening sequence and reduced-motion path share the same reveal operation. The reader presents an attached photo before the letter.

## Build and styles

TypeScript, esbuild and the unit-test runner read the `@/*` mapping from `tsconfig.json`. It resolves to `src/*`. The build copies `public/assets/` to `assets/` so previously saved image paths remain valid. Existing local journals depend on the browser profile and origin. Keep the generated HTML entry point in the same location.

The browser loads global styles and tokens, followed by base component rules, screens, auth and the illustrated paper theme. Preserve that order. The paper theme overrides base colors. Its variables retain their original scope and cascade position.

## Regression coverage

GitHub Actions uses Windows and Chrome to run `npm run check` on pushes and pull requests to main. Visual tests use a fixed date, Manila time, English locale and demo data at widths of 1360 and 390 pixels. Image dimensions must match. A screen fails if more than 1.5% of pixels differ by over 32 levels in any RGB channel or the mean maximum channel difference exceeds 2 even after averaging signed channel differences in 2×2 blocks. The pixel-count limit always uses full resolution. The tolerance allows small rendering differences. Interactive tests separately exercise the capsule opening, replay and skip controls.

See [Contributing](../CONTRIBUTING.md) for development commands and the baseline review process.
