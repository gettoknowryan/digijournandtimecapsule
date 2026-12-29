# Tomoni 共に

A personal browser diary with voice and video entries, a calendar, and letters to open on a future date.

![Tomoni time capsules](Collection.jpg)

## Run locally

Use Node.js 24 or 26 and npm.

```sh
npm ci
npm run build
```

Open the generated `index.html` in Chrome or Edge. Choose **Explore demo** to try sample entries. Rebuild after changing the source. The build generates the browser bundle and local font files.

## Where entries live

This edition keeps accounts and entries in browser storage. Keep using the same browser profile and origin. Clearing site data can remove the journal. Opening dates depend on the device clock.

The [previous Next.js and Supabase edition](https://github.com/gettoknowryan/digijournandtimecapsule/tree/backup/nextjs-0797962) remains available separately. This version does not migrate, read or update its cloud or SQLite journals.

## Checks

With Google Chrome installed, run these after the build.

```sh
npm test
node auth-test.cjs
node collection-test.cjs
node opening-test.cjs
```

The UI uses React, TypeScript, Three.js and locally bundled Fontsource families. Run `node gallery.cjs` to generate the desktop and mobile screen gallery.
