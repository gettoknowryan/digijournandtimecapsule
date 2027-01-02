# Contributing to Tomoni

Use Node.js 24 or 26, npm and Google Chrome. From a fresh checkout run `npm ci` and `npm run build`, then open `index.html` in Chrome. Use **Explore demo** for testing. Rebuild after editing the source.

## Making a change

1. Branch from current `main`. Keep the change focused and use a short commit subject such as `test: cover capsule status transitions`.
2. Put feature-specific UI in `src/features/` and reusable UI in `src/components/`. Use `@/` for imports across directories. See the [architecture guide](docs/architecture.md).
3. Run `npm run format`, then `npm run check`. Review the diff before committing. Leave generated builds, user media and local design exports out of Git.
4. Open a pull request with the reason for the change and the tests performed. Use demo data in public screenshots.

## Tests

- `npm run test:unit` runs journal and filtering rules without launching a browser.
- `npm run test:visual` compares a built app to the committed desktop and mobile images. On failure inspect the actual images in `output/visual/` or the GitHub Actions artifact alongside `tests/visual/baseline/`.
- `npm run test:e2e` exercises browser workflows, including synthetic microphone and camera input. The 3D test writes runtime fallback images. Rebuild before a separate visual test.
- For an intentional design change, build and run `npm run visual:update` locally. Review every changed image and explain the differences in the pull request. Never regenerate baselines to bypass a failed comparison.

## Dependency changes

Dependabot proposes weekly npm and GitHub Actions updates. Review compatibility and check results before merging. Changes to journal formats or browser storage require a compatibility plan and tests using disposable profiles.
