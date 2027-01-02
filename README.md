# Tomoni 共に

Tomoni is a diary that lives in your browser. Write about today, record a voice note or tuck a photo into a letter for your future self.

![Tomoni time capsules](docs/branding/Collection.jpg)

## Try it out

Choose **Explore demo** to open Mika’s diary. Pick a marked day on the calendar or go to **Time Capsules** and open the letter marked **Ready to read**. Turn the photo over to read the letter.

For your own entries, create a local account. You can add stickers, sketches, mood tags, voice notes and video. Bookmark a memory to find it again, or seal a letter in one of five wooden boxes and choose when it opens.

## Run locally

Use Node.js 24 or 26 and npm. Run these commands from the repository root.

```sh
npm ci
npm run build
```

Open `index.html` in Chrome or Edge. Rebuild after editing the source. The page loads `app.js`, `assets/` and `src/styles/` from the project folder.

## How it works

The React and TypeScript app uses Three.js for the wooden boxes, Lucide for icons and Fontsource for local fonts. IndexedDB stores entries through idb-keyval. Web Crypto protects local account data. MediaRecorder handles audio and video, with optional speech recognition.

## Project structure

Read the [architecture guide](docs/architecture.md) and [contributing guide](CONTRIBUTING.md) for implementation details and the review process.

| Path                          | Purpose                                                |
| ----------------------------- | ------------------------------------------------------ |
| `src/App.tsx`                 | Application entry point, session and view coordination |
| `src/features/`               | Auth, diary, calendar, capsule and bookmark UI         |
| `src/constants/`              | Navigation labels, storage limits and timing defaults  |
| `src/components/`             | Shared UI, navigation, illustrations and stationery    |
| `src/hooks/`                  | React state, journal loading and media capture         |
| `src/services/`               | Local accounts, storage and journal persistence        |
| `src/styles/`                 | Stylesheets in their original cascade order            |
| `src/types/` and `src/utils/` | Entry types, sample entries, filters and date helpers  |
| `public/assets/`              | Source artwork and license files                       |
| `scripts/`                    | Build, screen gallery and animation preview            |
| `tests/`                      | Unit, visual and end-to-end checks                     |
| `docs/branding/`              | Color palette, brand colors and UI preview             |

Edit artwork in `public/assets/`. The build copies it to `assets/` to keep existing journal image paths working.

## Where entries live

This edition keeps accounts and entries in browser storage. Keep using the same browser profile and origin. Clearing site data can remove the journal. Opening dates depend on the device clock.

The [previous Next.js and Supabase edition](https://github.com/gettoknowryan/digijournandtimecapsule/tree/07979627b7788545ddffb7c363f5ffebc4232c30) is available in the Git history. This version does not migrate, read or update its cloud or SQLite journals.

## Checks and previews

Install Google Chrome and run `npm run check` from the root after `npm ci`. GitHub Actions runs the same checks on pushes and pull requests to `develop` and `main`. For individual browser checks or previews, build first.

| Command                   | Purpose                                              |
| ------------------------- | ---------------------------------------------------- |
| `npm run lint`            | Check source, scripts and tests with ESLint          |
| `npm run format:check`    | Verify formatting without editing files              |
| `npm run format`          | Apply Prettier formatting                            |
| `npm run typecheck`       | Check TypeScript without emitting files              |
| `npm test`                | Run the main browser smoke test                      |
| `npm run test:all`        | Run unit, visual and end-to-end tests                |
| `npm run test:unit`       | Check filters, local accounts, storage and recording |
| `npm run test:visual`     | Compare 12 desktop and mobile screens                |
| `npm run test:e2e`        | Run seven browser checks                             |
| `npm run gallery`         | Generate the desktop and mobile screen gallery       |
| `npm run preview:opening` | Render the capsule opening GIF                       |

The capsule test regenerates fallback images in the runtime `assets/` directory. Run `npm run build` again to restore the source copies.
