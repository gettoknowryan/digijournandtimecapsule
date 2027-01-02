# Tomoni 共に

A personal browser diary with voice and video entries, a calendar, and letters to open on a future date.

![Tomoni time capsules](docs/branding/Collection.jpg)

## Run locally

Use Node.js 24 or 26 and npm. Run these commands from the repository root.

```sh
npm ci
npm run build
```

Open the generated `index.html` in Chrome or Edge. Choose **Explore demo** to try sample entries. Rebuild after changing the source. The build generates `app.js`, `index.html`, and the runtime `assets/` directory with local fonts. Keep `src/styles/` alongside the build because the HTML loads its stylesheets directly.

## Project structure

| Path | Purpose |
| --- | --- |
| `src/App.tsx` | Application entry point, navigation and editor |
| `src/pages/` | Diary, calendar, time capsule and bookmark views |
| `src/components/` | Shared React UI, illustrations, letter reader and 3D capsule |
| `src/hooks/` | React state and journal persistence |
| `src/styles/` | Stylesheets in their original cascade order |
| `src/types/` and `src/utils/` | Entry types, sample entries, journal helpers and texture generation |
| `public/assets/` | Source artwork and license files |
| `scripts/` | Build, screen gallery and animation preview |
| `tests/` | Browser checks using Playwright and Chrome |
| `docs/branding/` | Color palette, brand colors and UI preview |

Edit artwork in `public/assets/`. The build copies it to `assets/` to keep existing journal image paths working.

## Where entries live

This edition keeps accounts and entries in browser storage. Keep using the same browser profile and origin. Clearing site data can remove the journal. Opening dates depend on the device clock.

The [previous Next.js and Supabase edition](https://github.com/gettoknowryan/digijournandtimecapsule/tree/07979627b7788545ddffb7c363f5ffebc4232c30) is available in the Git history. This version does not migrate, read or update its cloud or SQLite journals.

## Checks and previews

Run these after the build with Google Chrome installed.

| Command | Purpose |
| --- | --- |
| `npm run typecheck` | Check TypeScript without emitting files |
| `npm test` | Run the main browser smoke test |
| `npm run test:all` | Run all six browser checks |
| `npm run gallery` | Generate the desktop and mobile screen gallery |
| `npm run preview:opening` | Render the capsule opening GIF |

The capsule test regenerates fallback images in the runtime `assets/` directory. Run `npm run build` again to restore the source copies.
