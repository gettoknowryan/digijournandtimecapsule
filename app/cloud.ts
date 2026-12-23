import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { blank, type Entry } from "./model";

type Content = Omit<Entry, "media" | "title" | "created" | "id" | "unlock"> & {
  attachments: string[];
};
type Header = {
  id: string;
  title: string;
  created_at: string;
  unlock_at: string | null;
  journal_content: Content | Content[] | null;
};
type Payload = { email?: string; password?: string; entry?: Entry };
let client: SupabaseClient;
const bucket = "tomoni-private";
const files = new Map<string, { paths: string[]; media: string[] }>();

function check(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}
async function loadEntries(uid: string) {
  const { data, error } = await client
    .from("journal_entries")
    .select(
      "id,title,created_at,unlock_at,journal_content(body,category,mood,theme,sticker,favorite,attachments)",
    )
    .eq("owner_id", uid)
    .order("created_at", { ascending: false })
    .returns<Header[]>();
  check(error);
  files.clear();
  const entries: Entry[] = [];
  for (const row of data || []) {
    const head = {
      id: row.id,
      title: row.title,
      created: Date.parse(row.created_at),
      unlock: row.unlock_at ? Date.parse(row.unlock_at) : 0,
    };
    // A missing join means RLS hid a sealed entry or a draft was interrupted.
    const content = Array.isArray(row.journal_content)
      ? row.journal_content[0]
      : row.journal_content;
    if (!content) {
      if (row.unlock_at) entries.push({ ...blank, ...head, locked: true });
      continue;
    }
    const { attachments, ...body } = content;
    const paths = attachments.map((name) => uid + "/" + row.id + "/" + name);
    const media = await Promise.all(
      paths.map(async (path) => {
        const { data: blob, error } = await client.storage
          .from(bucket)
          .download(path, { cacheNonce: crypto.randomUUID() });
        check(error);
        return new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(blob!);
        });
      }),
    );
    files.set(row.id, { paths, media });
    entries.push({ ...head, ...body, media });
  }
  return entries;
}
async function write(uid: string, e: Entry, remove: boolean) {
  const storage = client.storage.from(bucket);
  const table = () => client.from("journal_entries");
  const old = files.get(e.id);
  if (e.id && !old) throw new Error("Entry unavailable. Refresh your journal.");
  if (remove) {
    if (old?.paths.length) check((await storage.remove(old.paths)).error);
    check(
      (
        await table()
          .delete()
          .eq("id", e.id)
          .eq("owner_id", uid)
          .select("id")
          .single()
      ).error,
    );
    return;
  }
  if (!e.title.trim() || !e.category.trim())
    throw new Error("Enter a title and category.");
  let id = e.id;
  if (!id) {
    const { data, error } = await table()
      .insert({ title: e.title.trim() })
      .select("id")
      .single();
    check(error);
    id = data!.id;
  }
  const paths: string[] = [],
    uploaded: string[] = [];
  try {
    for (const src of e.media) {
      const index = old?.media.indexOf(src) ?? -1;
      if (old && index >= 0) {
        paths.push(old.paths[index]);
        continue;
      }
      if (!src.startsWith("data:")) throw new Error("Unsupported media.");
      const path = uid + "/" + id + "/" + crypto.randomUUID();
      const blob = await (await fetch(src)).blob();
      const mime = blob.type
        .replace("audio/x-wav", "audio/wav")
        .replace("audio/x-m4a", "audio/mp4");
      check(
        (
          await storage.upload(path, blob, {
            contentType: mime,
            cacheControl: "0",
          })
        ).error,
      );
      uploaded.push(path);
      paths.push(path);
    }
    const { media, ...doc } = e;
    const { error } = await client.rpc("save_journal", {
      target: id,
      doc,
      files: paths.map((p) => p.split("/")[2]),
      opens: e.unlock ? new Date(e.unlock).toISOString() : null,
    });
    check(error);
  } catch (err) {
    // Never remove existing media when the save fails.
    if (uploaded.length) await storage.remove(uploaded);
    if (!e.id) await table().delete().eq("id", id);
    throw err;
  }
  const stale = old?.paths.filter((path) => !paths.includes(path));
  if (stale?.length) await storage.remove(stale);
}
export async function journal(
  config: { url: string; key: string },
  action: string,
  payload: Payload,
) {
  client ??= createClient(config.url, config.key);
  const empty = { account: "", entries: [] as Entry[], warning: "" };
  if (action === "logout") {
    check((await client.auth.signOut({ scope: "local" })).error);
    files.clear();
    return empty;
  }
  if (action === "register" || action === "login") {
    const credentials = {
      email: payload.email!.trim(),
      password: payload.password!,
    };
    const { data, error } =
      action === "register"
        ? await client.auth.signUp({
            ...credentials,
            options: { emailRedirectTo: location.origin },
          })
        : await client.auth.signInWithPassword(credentials);
    check(error);
    if (!data.session)
      return {
        ...empty,
        warning: "Check your email to confirm your account, then sign in.",
      };
  }
  const {
    data: { session },
    error,
  } = await client.auth.getSession();
  check(error);
  if (!session) {
    files.clear();
    if (action === "list") return empty;
    throw new Error("Sign in to save your journal.");
  }
  if (action === "save" || action === "delete")
    await write(session.user.id, payload.entry!, action === "delete");
  return {
    entries: await loadEntries(session.user.id),
    account: session.user.email || "",
    warning: "",
  };
}
