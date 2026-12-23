# Tomoni · Digital Journal & Time Capsule

A multimedia diary for everyday memories and letters to your future self. Built with Next.js, TypeScript, Tailwind CSS and the browser MediaRecorder API. It supports a local SQLite preview and a separate Supabase mode.

## Run on your computer

Use Node.js 24 or 26 with npm. From this folder in VS Code, run the following commands.

```sh
npm ci
npm run dev
```

Open [Tomoni](http://127.0.0.1:3000). The server binds to your computer. If port 3000 is busy, use the port printed by Next.js.

## Try the journal

1. In local mode, explore the sample cards. Use the round profile button and choose **Create account** before saving anything you want to keep. Registration starts a separate empty journal. The preview uses a temporary cookie and ends on login, registration, cookie removal or after 30 days. In cloud mode, sign in or register and confirm your email if prompted.
2. Choose **New entry**, add a title, then write, attach files or record voice and video. Allow camera and microphone access when prompted. Use up to eight files totaling 8 MB per entry. Try JPEG, PNG, WebP, GIF, MP3, WAV, WebM or MP4. Browser support varies.
3. Choose a category, mood, theme and sticker. Save the entry. Open its card and choose **Edit entry** to revise or delete it.
4. Search by text or use **Filter** for category, date, mood and favorites. **Calendar** shows creation dates in local time.
5. Choose **Time Capsules** and **New capsule** or seal an existing entry in the editor. Pick a future local time. After confirmation the server returns only the title, identifier and dates with a lock flag. It blocks edits and deletion until the deadline. Opened capsules also appear in the journal.
6. For optional live transcription in supported browsers, check **Transcribe voice and video while recording** before recording. Speech processing may send audio to your browser's speech service. Edit the preview and press **Add to entry** to keep it. Uploaded clips do not get transcribed.
7. Sign in and open **Account** to enable a daily writing reminder. It uses device-local time and runs while Tomoni is open. Desktop alerts require notification permission. If you close the app you can see an in-app reminder on returning later that day.

## Living scrapbook

Open **Golden hour by the sea** in the signed-out cloud preview to play an original animated sunset and a synthetic voice note. The public demonstration clips are separate from personal media. Select the cassette play button or video thumbnail to listen or watch. Click outside the players on the page to turn it, or use the arrow buttons.

In **New entry** or **New capsule**, select a camera preference before recording video. Available camera choices depend on hardware and browser permissions. **Voice** and **Video** start recording immediately after permission is granted. Pause and resume as needed. Stop to review the clip, or cancel to discard it. Retaking keeps the previous clip until a replacement is recorded. The timer excludes pauses. Recording stops near the remaining 8 MB entry limit.

## Local storage and recovery

The local route in [app/api/journal/route.ts](app/api/journal/route.ts) stores accounts, session hashes, entries and inline media in `.tomoni/diary.sqlite`. It uses salted scrypt password hashes and HTTP-only cookies. Keep the folder private. Anyone with access to the database or control over the computer clock can bypass the app's privacy controls. Files are unencrypted. Use sample data during development.

Every successful save or deletion refreshes one of three local SQLite snapshot slots, selected by calendar day. Older snapshots may retain deleted entries. These copies share the same disk. For recovery, stop the app, preserve the original database, then copy the desired `backup-*.sqlite` file to `diary.sqlite` and restart. This restores all local accounts to that point. The database, backups and test sessions are excluded from Git.

## Supabase configuration

1. In a fresh development project apply [the schema and policies](supabase/migrations/20261223125350_journal.sql) followed by [the cloud save function](supabase/migrations/20261223125354_cloud.sql). Each migration runs once.
2. In Supabase Auth, allow the actual application origin as a redirect URL for email confirmation. Include the local port during development.
3. Copy [.env.example](.env.example) to `.env.local`. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` from the project. Only use a publishable key beginning with `sb_publishable_`. The browser receives this value. Keep secret and service role keys out of the app.
4. Restart Next.js and check that the footer says **Private journal · Supabase**. Local accounts and entries remain on disk. Switching modes does not copy local passwords, sessions or journal data to the cloud.
5. Before release, verify account isolation, file access, sealed entries and email confirmation with two development accounts. Configure independent backups for PostgreSQL and Storage. For Vercel, set both variables in the destination environment. The local API refuses Vercel requests without cloud configuration.

The [Supabase client](app/cloud.ts) uses the signed-in account and database row policies. The database separates headers from content, compares opening times against database time, and limits reads of private files to open entries. Supabase Storage uploads and database writes are separate operations. Interrupted writes or removing a file while sealing may leave unreferenced private objects. The current client loads open attachments into memory and is intended for small journals. Test large libraries before production use.

## Verification

With Google Chrome installed, run the following commands.

```sh
npm run build
npm test
```

The PostgreSQL suite uses PGlite with local substitutes for Supabase identity and storage tables. Playwright starts a separate production server on port 3028 with a test database under `.tomoni/tests`. Tests cover registration, login, session isolation, backups, server lock enforcement, timed release, mobile mixed-media editing, search, calendar navigation, deletion and the capsule countdown. Camera and microphone input are simulated. The cloud test uses the real client with simulated HTTP responses for Auth, PostgreSQL and Storage. It also checks the in-app reminder.

## Assets

The landscape and book mark are original inline SVG artwork. The preview uses two Unsplash photographs, [beach](https://images.unsplash.com/photo-1473116763249-2faaef81ccda) and [mountain lake](https://images.unsplash.com/photo-1470770841072-f978cf4d019e). Fonts are served locally via Fontsource.
