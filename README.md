# Tomoni · Digital Journal & Time Capsule

A local prototype for recording everyday memories and writing to your future self. Built with Next.js, TypeScript, Tailwind CSS and the browser MediaRecorder API.

## Run on your computer

Use Node.js 24 or 26 with npm. From this folder in VS Code, run the following commands.

```sh
npm ci
npm run dev
```

Open [Tomoni](http://127.0.0.1:3000). The server binds to your computer. If port 3000 is busy, use the port printed by Next.js.

## Try the journal

1. Explore the sample cards. Use the round profile button and choose **Create account** before saving anything you want to keep. Registration starts a separate empty journal. The preview uses a temporary cookie and ends on login, registration, cookie removal or after 30 days.
2. Choose **New entry**, add a title, then write, attach files or record voice and video. Allow camera and microphone access when prompted. Use up to eight files totaling 8 MB per entry. Try JPEG, PNG, WebP, GIF, MP3, WAV, WebM or MP4. Browser support varies.
3. Choose a category, mood, theme and sticker. Save the entry. Open its card and choose **Edit entry** to revise or delete it.
4. Search by text or use **Filter** for category, date, mood and favorites. **Calendar** shows creation dates in local time.
5. Choose **Time Capsules** and **New capsule** or seal an existing entry in the editor. Pick a future local time. After confirmation the server returns only the title, identifier and dates with a lock flag. It blocks edits and deletion until the deadline. Opened capsules also appear in the journal.

## Local storage and recovery

The local route in [app/api/journal/route.ts](app/api/journal/route.ts) stores accounts, session hashes, entries and inline media in `.tomoni/diary.sqlite`. It uses salted scrypt password hashes and HTTP-only cookies. Keep the folder private. Anyone with access to the database or control over the computer clock can bypass the app's privacy controls. Files are unencrypted. Use sample data during development.

Every successful save or deletion refreshes one of three local SQLite snapshot slots, selected by calendar day. Older snapshots may retain deleted entries. These copies share the same disk. For recovery, stop the app, preserve the original database, then copy the desired `backup-*.sqlite` file to `diary.sqlite` and restart. This restores all local accounts to that point. The database, backups and test sessions are excluded from Git.

## Supabase preparation

[The proposed PostgreSQL migration](supabase/migrations/202612230001_journal.sql) separates visible headers from private content. It includes owner-based row policies, a private media bucket and an access check against database time. Apply only to a fresh development project after review. Create entries as drafts, write content, upload media under `user-id/entry-id/random-file-name`, then set the unlock date last. Remove media before deleting an open entry.

Cloud integration is pending. The running app uses SQLite and local sign-in. Before deploying, connect Supabase Auth, replace the local route's storage layer, validate policies with real accounts and Storage, and configure off-device backups. Avoid persistent media links that could remain usable after sealing. The local API refuses Vercel requests to prevent saving to temporary disk. Additional roadmap work includes transcription and reminders.

## Verification

With Google Chrome installed, run the following commands.

```sh
npm run build
npm test
```

The PostgreSQL suite uses PGlite with local substitutes for Supabase identity and storage tables. Playwright starts a separate production server on port 3028 with a test database under `.tomoni/tests`. Tests cover registration, login, session isolation, backups, server lock enforcement, timed release, mobile mixed-media editing, search, calendar navigation, deletion and the capsule countdown. Camera and microphone input are simulated.

## Assets

The landscape and book mark are original inline SVG artwork. The preview uses two Unsplash photographs, [beach](https://images.unsplash.com/photo-1473116763249-2faaef81ccda) and [mountain lake](https://images.unsplash.com/photo-1470770841072-f978cf4d019e). Fonts are served locally via Fontsource.
