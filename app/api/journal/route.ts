import { NextRequest, NextResponse } from "next/server";
import {
  randomUUID,
  randomBytes,
  scrypt,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
import { mkdirSync, rmSync, renameSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { Entry, moods, themes, samples } from "../../model";

const derive = promisify(scrypt);
const directory = process.env.TOMONI_TEST === "1" ? ".tomoni/tests" : ".tomoni";
let db: DatabaseSync;
function database() {
  if (!db) {
    mkdirSync(directory, { recursive: true });
    db = new DatabaseSync(directory + "/diary.sqlite");
    db.exec(`PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,email TEXT UNIQUE,salt TEXT,hash BLOB);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS entries(owner TEXT,id TEXT,doc TEXT,PRIMARY KEY(owner,id));`);
  }
  return db;
}
const digest = (s: string) => createHash("sha256").update(s).digest("hex");
const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status });
const lifetime = 60 * 60 * 24 * 30;
const attempts = new Map<string, number[]>();
function snapshot() {
  const file = directory + "/backup-" + (new Date().getDate() % 3) + ".sqlite";
  const tmp = file + ".tmp";

  rmSync(tmp, { force: true });
  db.prepare("VACUUM INTO ?").run(tmp);
  renameSync(tmp, file);
}
function validMedia(m: unknown) {
  return (
    typeof m === "string" &&
    (["/sea.jpg", "/lake.jpg"].includes(m) ||
      /^data:(image\/(jpeg|png|gif|webp)|audio\/(webm|mpeg|ogg|wav|mp4|x-wav|x-m4a)|video\/(webm|mp4|quicktime));base64,[a-zA-Z0-9+/]+=*$/.test(
        m,
      ))
  );
}
function visible(e: Entry) {
  return e.unlock > Date.now()
    ? {
        id: e.id,
        title: e.title,
        created: e.created,
        unlock: e.unlock,
        locked: true,
      }
    : e;
}
export async function POST(req: NextRequest) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (process.env.TOMONI_TEST !== "1" && (url || key)) {
    // Only a publishable key may cross this boundary.
    if (
      !url ||
      !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url) ||
      !key?.startsWith("sb_publishable_")
    )
      return fail("Check the Supabase URL and publishable key.", 503);
    return NextResponse.json(
      { cloud: { url, key } },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
  if (process.env.VERCEL)
    return fail("Configure cloud storage before deployment.", 503);
  if (
    req.headers.get("content-type") !== "application/json" ||
    (req.headers.get("origin") &&
      new URL(req.headers.get("origin")!).host !== req.headers.get("host"))
  )
    return fail("Invalid origin", 403);
  if (Number(req.headers.get("content-length")) > 12000000)
    return fail("Attachments exceed 8 MB.");
  const data = await req.json().catch(() => null);
  if (!data) return fail("Invalid request");
  const { action, email, password } = data;
  const sql = database();
  let token = req.cookies.get("tomoni")?.value || "";
  const session = sql
    .prepare(
      "select owner,email from sessions left join accounts on accounts.id=owner where token=? and expires>?",
    )
    .get(digest(token), Date.now());
  let owner = session?.owner as string;
  let account = session?.email as string | null;
  let fresh = false;
  const issue = () => {
    sql
      .prepare("delete from sessions where token=? or expires<=?")
      .run(digest(token), Date.now());
    token = randomBytes(32).toString("hex");
    sql
      .prepare("insert into sessions values (?,?,?)")
      .run(digest(token), owner, Date.now() + lifetime * 1000);
    fresh = true;
  };
  if (action === "login" || action === "register") {
    if (
      typeof email !== "string" ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      email.length > 254 ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 256
    )
      return fail("Enter a valid email and an 8–256 character password.");
    account = email.trim().toLowerCase();
    const recent = (attempts.get(account) || []).filter(
      (t) => Date.now() - t < 60000,
    );
    if (recent.length >= 8)
      return fail("Please wait a minute before trying again.", 429);
    attempts.set(account, [...recent, Date.now()]);
    const row = sql
      .prepare("select * from accounts where email=?")
      .get(account);
    const salt = (row?.salt as string) || randomUUID();
    const key = (await derive(password, salt, 64)) as Buffer;
    if (action === "register") {
      owner = randomUUID();
      if (
        !sql
          .prepare("insert or ignore into accounts values(?,?,?,?)")
          .run(owner, account, salt, key).changes
      )
        return fail("Account already exists. Sign in instead.");
    } else {
      if (!row || !timingSafeEqual(key, row.hash as Uint8Array))
        return fail("Incorrect email or password.", 401);
      owner = row.id as string;
    }
    issue();
  } else if (action === "logout" || (!owner && action === "list")) {
    owner = randomUUID();
    account = null;
    issue();
    for (const e of samples())
      sql
        .prepare("insert into entries values(?,?,?)")
        .run(owner, e.id, JSON.stringify(e));
  }
  if (!owner) return fail("Session expired. Reload to sign in again.", 401);
  let warning = "";
  if (action === "save" || action === "delete") {
    const input = data.entry;
    if (typeof input?.id !== "string") return fail("Invalid entry");
    const prior = sql
      .prepare("select doc from entries where owner=? and id=?")
      .get(owner, input.id);
    const old: Entry | undefined = prior && JSON.parse(prior.doc as string);
    if (input.id && !old) return fail("Entry not found.", 404);
    if (old && old.unlock > Date.now())
      return fail("This capsule is still sealed.", 403);
    if (action === "delete") {
      if (!old) return fail("Entry not found.", 404);
      sql
        .prepare("delete from entries where owner=? and id=?")
        .run(owner, old.id);
    } else {
      const {
        title,
        body,
        unlock,
        mood,
        theme,
        media,
        sticker,
        favorite,
        category,
      } = input;
      if (
        typeof title !== "string" ||
        !title.trim() ||
        title.length > 120 ||
        typeof body !== "string" ||
        body.length > 30000 ||
        !moods.includes(mood) ||
        !Number.isInteger(theme) ||
        !themes[theme] ||
        typeof category !== "string" ||
        !category.trim() ||
        category.length > 40 ||
        typeof sticker !== "string" ||
        sticker.length > 12 ||
        typeof favorite !== "boolean" ||
        !Array.isArray(media) ||
        media.length > 8 ||
        !media.every(validMedia) ||
        media.join("").length > 11200000
      )
        return fail(
          "Check your title, category and attachments. Use supported files up to 8 MB total.",
        );
      if (
        !Number.isSafeInteger(unlock) ||
        unlock > 8640000000000000 ||
        (unlock !== 0 && unlock !== old?.unlock && unlock <= Date.now())
      )
        return fail("Choose a future unlock time.");
      const entry: Entry = {
        id: old?.id || randomUUID(),
        created: old?.created || Date.now(),
        title: title.trim(),
        body,
        unlock,
        mood,
        theme,
        media,
        sticker,
        favorite,
        category: category.trim(),
      };
      sql
        .prepare("insert or replace into entries values(?,?,?)")
        .run(owner, entry.id, JSON.stringify(entry));
    }
    try {
      snapshot();
    } catch {
      warning = "Changes saved, but the local backup failed.";
    }
  }
  const entries = sql
    .prepare("select doc from entries where owner=?")
    .all(owner)
    .map((r) => visible(JSON.parse(r.doc as string)))
    .sort((a, b) => b.created - a.created);
  const res = NextResponse.json(
    { entries, account, warning, now: Date.now() },
    { headers: { "Cache-Control": "no-store" } },
  );
  if (fresh)
    res.cookies.set("tomoni", token, {
      httpOnly: true,
      sameSite: "strict",
      secure: req.nextUrl.protocol === "https:",
      path: "/",
      maxAge: lifetime,
    });
  return res;
}
