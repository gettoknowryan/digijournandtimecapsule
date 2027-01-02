# Contributing to Tomoni

Use Node.js 24 or 26, npm and Google Chrome. From a fresh checkout run `npm ci` and `npm run build`, then open `index.html` in Chrome. Use **Explore demo** for testing. Rebuild after editing the source.

## Making a change

1. Start from `develop`. Keep each commit focused, for example `test: cover capsule status transitions`.
2. Put feature-specific UI in `src/features/` and reusable UI in `src/components/`. Use `@/` for imports across directories. See the [architecture guide](docs/architecture.md).
3. Run `npm run format`, then `npm run check`. Review the diff before committing. Leave generated builds, user media and local design exports out of Git.
4. Push changes to `develop` first. When ready, open a pull request from `develop` to `main`. Include what changed, how you tested it and screenshots with demo data if the UI changed.

## Tests

- `npm run test:unit` checks journal filters, local accounts, storage and recording. The tests use an in-memory IndexedDB and simulated media tracks.
- `npm run test:visual` compares a built app to the committed desktop and mobile images. On failure inspect the actual images in `output/visual/` or the GitHub Actions artifact alongside `tests/visual/baseline/`.
- `npm run test:e2e` exercises browser workflows, including synthetic microphone and camera input. The 3D test writes runtime fallback images. Rebuild before a separate visual test.
- For an intentional design change, build and run `npm run visual:update` locally. Review every changed image and explain the differences in the pull request. Never regenerate baselines to bypass a failed comparison.

## Dependency changes

Review npm and GitHub Actions updates manually. Check compatibility and test results before merging. Changes to journal formats or browser storage require a compatibility plan and tests using disposable profiles.
