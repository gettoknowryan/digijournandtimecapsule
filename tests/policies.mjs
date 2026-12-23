import { PGlite } from "@electric-sql/pglite";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const db = new PGlite();
const alice = crypto.randomUUID(),
  bob = crypto.randomUUID();
try {
  // Minimal Supabase stand-ins. Exercise actual Postgres privileges and RLS.
  await db.exec(`
 create role authenticated;create role anon;
 create schema auth;create schema storage;
 create table auth.users(id uuid primary key);
 insert into auth.users values ('${alice}'),('${bob}');
 create function auth.uid() returns uuid language sql stable as $$select current_setting('app.uid')::uuid$$;
 create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text);
 alter table storage.objects enable row level security;
 grant usage on schema storage, auth to authenticated;
 grant select,insert,update,delete on storage.objects to authenticated;`);
  await db.exec(
    await readFile("supabase/migrations/20261223125350_journal.sql", "utf8"),
  );
  await db.exec(
    await readFile("supabase/migrations/20261223125354_cloud.sql", "utf8"),
  );
  await db.exec(`set role authenticated;set app.uid='${alice}';`);
  const id = (
    await db.query(
      "insert into journal_entries(title) values ('letter') returning id",
    )
  ).rows[0].id;
  await db.exec(`insert into journal_content(entry_id,body) values ('${id}','private');
 insert into storage.objects values ('tomoni-private','${alice}/${id}/photo.jpg')`);
  async function check(headers, content) {
    for (const table of [
      "journal_entries",
      "journal_content",
      "storage.objects",
    ]) {
      assert.equal(
        (await db.query("select * from " + table)).rows.length,
        table === "journal_entries" ? headers : content,
        table,
      );
    }
  }
  await check(1, 1);
  const doc = JSON.stringify({
    title: "New title",
    body: "Mixed media",
    category: "Personal",
    mood: "Happy",
    theme: 0,
    sticker: "",
    favorite: true,
  });
  const save = () =>
    db.query("select save_journal($1,$2,$3,now()+interval '1 hour')", [
      id,
      doc,
      [crypto.randomUUID()],
    ]);
  await db.exec(`set app.uid='${bob}'`);
  await check(0, 0);
  await assert.rejects(save, /missing or sealed/);
  await db.exec(`set app.uid='${alice}'`);
  await save();
  await assert.rejects(save, /missing or sealed/);
  await check(1, 0);
  await db.exec(
    "update journal_entries set unlock_at=null;delete from journal_entries",
  );
  await check(1, 0);
  await db.exec(
    "reset role;update journal_entries set unlock_at=now()-interval '1 second';set role authenticated",
  );
  await check(1, 1);
  assert.equal(
    (await db.query("select body from journal_content")).rows[0].body,
    "Mixed media",
  );
  console.log("PostgreSQL policy tests passed");
} finally {
  await db.close();
}
