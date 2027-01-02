# Tomoni 共に

A personal browser diary with voice and video entries, a calendar, and letters to open on a future date.

![Tomoni time capsules](docs/branding/Collection.jpg)

## Features

- Write diary entries with photos, doodles, stickers and mood tags.
- Record voice and video, add transcripts, and revisit memories using the calendar, search or bookmarks.
- Seal letters in one of five wooden boxes. When the date arrives, play the 3D opening sequence, view the photo and turn it over to read the letter.
- Explore a demo journal or create a local account.

## Technology

| Area                        | Tools                                                    |
| --------------------------- | -------------------------------------------------------- |
| Interface                   | React, TypeScript, CSS and Lucide                        |
| Illustrations and animation | Three.js, Canvas and Fontsource                          |
| Local data                  | IndexedDB via idb-keyval, Web Crypto                     |
| Browser recording           | MediaRecorder and optional speech recognition            |
| Build and checks            | esbuild, ESLint, Prettier, Playwright and GitHub Actions |

## Run locally

Use Node.js 24 or 26 and npm. Run these commands from the repository root.

```sh
npm ci
npm run build
```

Open the generated `index.html` in Chrome or Edge. Choose **Explore demo** to try sample entries. Rebuild after changing the source. The build generates `app.js`, `index.html`, and the runtime `assets/` directory with local fonts. Keep `src/styles/` alongside the build because the HTML loads its stylesheets directly.

## Project structure

Read the [architecture guide](docs/architecture.md) and [contributing guide](CONTRIBUTING.md) for implementation details and the review process.

| Path                          | Purpose                                                             |
| ----------------------------- | ------------------------------------------------------------------- |
| `src/App.tsx`                 | Application entry point, session and view coordination              |
| `src/features/`               | Auth, diary, calendar, capsule and bookmark UI                      |
| `src/constants/`              | Shared quotas, recording limits and timing defaults                 |
| `src/components/`             | Shared UI, navigation, illustrations and stationery                 |
| `src/hooks/`                  | React state, journal loading and media capture                      |
| `src/services/`               | Local accounts, storage and journal persistence                     |
| `src/styles/`                 | Stylesheets in their original cascade order                         |
| `src/types/` and `src/utils/` | Entry types, sample entries, journal helpers and texture generation |
| `public/assets/`              | Source artwork and license files                                    |
| `scripts/`                    | Build, screen gallery and animation preview                         |
| `tests/`                      | Unit, visual and end-to-end checks                                  |
| `docs/branding/`              | Color palette, brand colors and UI preview                          |

Edit artwork in `public/assets/`. The build copies it to `assets/` to keep existing journal image paths working.

## Where entries live

This edition keeps accounts and entries in browser storage. Keep using the same browser profile and origin. Clearing site data can remove the journal. Opening dates depend on the device clock.

The [previous Next.js and Supabase edition](https://github.com/gettoknowryan/digijournandtimecapsule/tree/07979627b7788545ddffb7c363f5ffebc4232c30) is available in the Git history. This version does not migrate, read or update its cloud or SQLite journals.

## Checks and previews

Install Google Chrome and run `npm run check` from the root after `npm ci`. GitHub Actions runs the same checks on pushes and pull requests to `main`. For individual browser checks or previews, build first.

| Command                   | Purpose                                        |
| ------------------------- | ---------------------------------------------- |
| `npm run lint`            | Check source, scripts and tests with ESLint    |
| `npm run format:check`    | Verify formatting without editing files        |
| `npm run format`          | Apply Prettier formatting                      |
| `npm run typecheck`       | Check TypeScript without emitting files        |
| `npm test`                | Run the main browser smoke test                |
| `npm run test:all`        | Run unit, visual and end-to-end tests          |
| `npm run test:unit`       | Run journal logic tests                        |
| `npm run test:visual`     | Compare 12 desktop and mobile screens          |
| `npm run test:e2e`        | Run seven browser checks                       |
| `npm run gallery`         | Generate the desktop and mobile screen gallery |
| `npm run preview:opening` | Render the capsule opening GIF                 |

The capsule test regenerates fallback images in the runtime `assets/` directory. Run `npm run build` again to restore the source copies.
