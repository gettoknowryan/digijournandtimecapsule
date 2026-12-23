"use client";
import { useEffect, useState, useRef } from "react";
import {
  BookOpen,
  CalendarDays,
  Hourglass,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Feather,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Heart,
  LockKeyhole,
  Sun,
  Plus,
  X,
  LogOut,
  PenLine,
  Image as Picture,
  Mic,
  Video,
  MailOpen,
  UserRound,
} from "lucide-react";
import { Entry, blank, day, faces, moods, samples } from "./model";
import Editor, { Attachment } from "./Editor";
import Landscape from "./Landscape";
import Reminder from "./Reminder";

const tabs = ["Journal", "Time Capsules", "Calendar"];
const date = (n: number, full = false) =>
  new Date(n).toLocaleDateString("en-US", {
    month: full ? "long" : "short",
    day: "numeric",
    year: "numeric",
    weekday: full ? "long" : undefined,
  });
function Clock({ until, reload }: { until: number; reload: () => void }) {
  const [seconds, count] = useState(
    Math.max(0, Math.ceil((until - Date.now()) / 1000)),
  );
  useEffect(() => {
    const timer = setInterval(() => {
      const left = Math.ceil((until - Date.now()) / 1000);
      count(Math.max(0, left));
      if (left <= 0) {
        clearInterval(timer);
        reload();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  return (
    <span>
      {Math.floor(seconds / 86400)}d {Math.floor(seconds / 3600) % 24}h{" "}
      {Math.floor(seconds / 60) % 60}m {seconds % 60}s
    </span>
  );
}
function Calendar({
  selected,
  choose,
  entries,
}: {
  selected: string;
  choose: (d: string) => void;
  entries: Entry[];
}) {
  const [month, move] = useState(
    () => new Date(selected ? selected + "T12:00" : Date.now()),
  );
  const y = month.getFullYear(),
    m = month.getMonth(),
    days = new Date(y, m + 1, 0).getDate(),
    offset = new Date(y, m, 1).getDay();
  return (
    <section className="calendar">
      <div className="flex justify-between items-center">
        <button
          aria-label="Previous month"
          onClick={() => move(new Date(y, m - 1, 1))}
        >
          <ChevronLeft />
        </button>
        <h2>
          {month.toLocaleString("en-US", { month: "long", year: "numeric" })}
        </h2>
        <button
          aria-label="Next month"
          onClick={() => move(new Date(y, m + 1, 1))}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="grid grid-cols-7 text-center gap-1 mt-4">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <small key={d}>{d}</small>
        ))}
        {Array.from({ length: days + offset }, (_, i) => {
          const n = i - offset + 1,
            k = day(+new Date(y, m, n));
          return n < 1 ? (
            <span key={i} />
          ) : (
            <button
              key={i}
              className={
                (selected === k ? "selected " : "") +
                (entries.some((e) => day(e.created) === k) ? "marked" : "")
              }
              onClick={() => choose(k === selected ? "" : k)}
            >
              {n}
            </button>
          );
        })}
      </div>
    </section>
  );
}
function Logo() {
  return (
    <span className="brand">
      <svg viewBox="0 0 48 44" aria-hidden>
        <path
          fill="#cd6046"
          d="M2 8Q12 5 22 12V40Q13 34 2 36ZM46 8Q36 5 26 12V40Q35 34 46 36Z"
        />
        <path
          fill="#f18b67"
          d="M7 2Q17 3 23 10V36Q16 30 7 30ZM41 2Q31 3 25 10V36Q32 30 41 30Z"
        />
        <path
          fill="#fff8ec"
          d="M24 28C19 23 12 20 16 15Q20 11 24 16Q28 11 32 15C36 20 29 23 24 28Z"
        />
      </svg>
      Tomoni
    </span>
  );
}
export default function Home() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [account, user] = useState("");
  const [cloud, setCloud] = useState<{ url: string; key: string } | null>(null);
  const preview = !!cloud && !account;
  const [ready, loaded] = useState(false),
    [busy, working] = useState(false);
  const [tab, go] = useState(0),
    [list, layout] = useState(false);
  const [query, search] = useState(""),
    [category, cat] = useState(""),
    [mood, feel] = useState(""),
    [selected, choose] = useState("");
  const [fav, stars] = useState(false),
    [filters, filter] = useState(false);
  const [modal, show] = useState(""),
    [entry, pick] = useState(blank),
    [error, warn] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const started = useRef(false);
  const reminderId = (cloud?.url || "local") + "/" + account;
  function reset() {
    search("");
    cat("");
    feel("");
    choose("");
    stars(false);
    filter(false);
  }
  function open(name: string, e = blank) {
    warn("");
    pick(e);
    show(name);
  }
  async function api(action = "list", payload: object = {}) {
    working(true);
    warn("");
    try {
      let data;
      if (!cloud) {
        const res = await fetch("/api/journal", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, ...payload }),
        });
        data = await res.json();
        if (!res.ok) {
          warn(data.error);
          return false;
        }
      }
      const config = cloud || data?.cloud;
      if (config) {
        setCloud(config);
        const { journal } = await import("./cloud");
        data = await journal(config, action, payload);
      }
      setEntries(
        config && !data.account
          ? samples().map((e) =>
              e.unlock
                ? {
                    ...blank,
                    id: e.id,
                    created: e.created,
                    title: e.title,
                    unlock: e.unlock,
                    locked: true,
                  }
                : e,
            )
          : data.entries,
      );
      user(data.account || "");
      loaded(true);
      if (action !== "list") {
        show("");
        pick(blank);
      }
      if (["login", "register", "logout"].includes(action)) {
        reset();
        go(0);
      }
      if (data.warning) warn(data.warning);
      return true;
    } catch (err) {
      warn(
        err instanceof Error
          ? err.message
          : "Unable to reach the diary. Please try again.",
      );
    } finally {
      working(false);
    }
  }
  useEffect(() => {
    if (!started.current) {
      started.current = true;
      api();
    }
  }, []);
  useEffect(() => {
    if (modal) dialog.current?.showModal();
    else dialog.current?.close();
  }, [modal]);
  const filtered = !!(query || category || mood || selected || fav);
  const results = entries.filter(
    (e) =>
      (tab === 2 || (tab === 1 ? !!e.unlock : !e.locked)) &&
      (!selected || day(e.created) === selected) &&
      (!fav || e.favorite) &&
      (!mood || mood === e.mood) &&
      (!category || category === e.category) &&
      [e.title, e.body, e.category, e.mood]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  const close = () => {
    if (!busy) {
      pick(blank);
      show("");
      warn("");
    }
  };
  return (
    <>
      <header>
        <div className="wrap top">
          <button
            aria-label="Tomoni home"
            onClick={() => {
              go(0);
              reset();
            }}
          >
            <Logo />
          </button>
          <nav>
            {[BookOpen, Hourglass, CalendarDays].map((Icon, i) => (
              <button
                key={i}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => {
                  go(i);
                  reset();
                }}
              >
                <Icon />
                {tabs[i]}
              </button>
            ))}
          </nav>
          <button
            className="profile"
            aria-label="Account"
            onClick={() => open(account ? "account" : "login")}
          >
            <span>
              {account ? (
                account[0].toUpperCase()
              ) : (
                <UserRound className="mx-auto my-2" />
              )}
            </span>
            <ChevronDown />
          </button>
        </div>
      </header>
      <main className="wrap">
        <section className="hero">
          <Landscape />
          <div className="welcome">
            <div className="today" suppressHydrationWarning>
              <Sun />
              {ready ? date(Date.now(), true) : ""}
            </div>
            <h1>
              {["My Journal", "Time Capsules", "Calendar"][tab]}
              <svg viewBox="0 0 40 42" aria-hidden>
                <path
                  d="M5 20L11 4M16 26L32 13M21 36L36 34"
                  fill="none"
                  stroke="#df7751"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </h1>
            <p>
              {
                [
                  "A little space for your everyday memories.",
                  "Letters and memories for your future self.",
                  "Revisit your memories, one day at a time.",
                ][tab]
              }
            </p>
            <div className="flex gap-3 items-center">
              <button
                className="primary"
                disabled={!ready || busy}
                onClick={() => open(cloud && !account ? "login" : "edit")}
              >
                {tab === 1 ? <Plus /> : <PenLine />}
                {cloud && !account
                  ? "Sign in to write"
                  : tab === 1
                    ? "New capsule"
                    : "New entry"}
              </button>
              {preview && (
                <button className="register" onClick={() => open("register")}>
                  Create account
                </button>
              )}
            </div>
          </div>
        </section>
        {account && (
          <Reminder
            identity={reminderId}
            settings={false}
            write={() => {
              go(0);
              open("edit");
            }}
          />
        )}
        {tab === 2 && (
          <Calendar selected={selected} choose={choose} entries={entries} />
        )}
        <section className="toolbar">
          <h2>
            {preview
              ? tab === 1
                ? "Sample capsules"
                : "Sample entries"
              : selected
                ? date(+new Date(selected + "T12:00"))
                : filtered
                  ? "Results"
                  : tab === 1
                    ? "Your capsules"
                    : "Recent entries"}
          </h2>
          <div className="actions">
            <label className="search">
              <Search />
              <input
                type="search"
                placeholder="Search entries..."
                value={query}
                onChange={(v) => search(v.target.value)}
              />
            </label>
            <button
              className={
                "filter " + (filters || mood || category || fav ? "active" : "")
              }
              onClick={() => filter(!filters)}
              aria-expanded={filters}
            >
              <SlidersHorizontal />
              Filter
            </button>
            <div className="toggle">
              {[LayoutGrid, List].map((Icon, i) => (
                <button
                  key={i}
                  aria-label={i ? "List view" : "Grid view"}
                  aria-pressed={!!i === list}
                  onClick={() => layout(!!i)}
                >
                  <Icon />
                </button>
              ))}
            </div>
          </div>
        </section>
        {filters && (
          <div className="filters">
            <select
              aria-label="Filter category"
              value={category}
              onChange={(v) => cat(v.target.value)}
            >
              <option value="">All categories</option>
              {Array.from(
                new Set(entries.map((e) => e.category).filter(Boolean)),
              ).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <select
              aria-label="Filter mood"
              value={mood}
              onChange={(v) => feel(v.target.value)}
            >
              <option value="">All moods</option>
              {moods.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
            <input
              aria-label="Filter date"
              type="date"
              value={selected}
              onChange={(v) => choose(v.target.value)}
            />
            <button aria-pressed={fav} onClick={() => stars(!fav)}>
              <Heart fill={fav ? "currentColor" : "none"} />
              Favorites
            </button>
          </div>
        )}
        {filtered && (
          <button className="clear" onClick={reset}>
            <X />
            Clear filters
          </button>
        )}
        {!modal && error && <p role="alert">{error}</p>}
        <div className={"cards " + (list ? "rows" : "")}>
          {results.map((e, i) => {
            const photo = e.media?.find(
              (s) => s.startsWith("/") || s.startsWith("data:image"),
            );
            return (
              <article
                key={e.id}
                className={
                  "card theme" +
                  e.theme +
                  (photo ? " photo" : " note") +
                  (e.locked ? " locked" : "")
                }
              >
                <button
                  className="whole"
                  aria-label={"Read " + e.title}
                  onClick={() => open("read", e)}
                />
                {photo && (
                  <div className={"print tape" + (i % 3)}>
                    <img alt="" src={photo} />
                  </div>
                )}
                <div className="copy">
                  <div className="stamp">
                    {e.locked ? (
                      <LockKeyhole />
                    ) : e.unlock ? (
                      <MailOpen />
                    ) : null}
                    {date(e.created)}
                  </div>
                  <h3>{e.title}</h3>
                  {e.locked ? (
                    <>
                      <p>Opens {date(e.unlock)}</p>
                      <Clock until={e.unlock} reload={() => api()} />
                    </>
                  ) : (
                    <>
                      <p>{e.body}</p>
                      <div className="meta">
                        <span>
                          {faces[moods.indexOf(e.mood)]} {e.mood}
                        </span>
                        {photo && <Picture />}
                        {e.media.some((s) => s.startsWith("data:audio")) && (
                          <Mic />
                        )}
                        {e.media.some((s) => s.startsWith("data:video")) && (
                          <Video />
                        )}
                      </div>
                    </>
                  )}
                </div>
                {e.sticker && <b className="sticker">{e.sticker}</b>}
                {!e.locked && (
                  <button
                    className="favorite"
                    aria-label={"Favorite " + e.title}
                    aria-pressed={e.favorite}
                    disabled={busy}
                    onClick={() =>
                      preview
                        ? open("login")
                        : api("save", {
                            entry: { ...e, favorite: !e.favorite },
                          })
                    }
                  >
                    <Heart fill={e.favorite ? "currentColor" : "none"} />
                  </button>
                )}
              </article>
            );
          })}
        </div>
        {!results.length && (
          <div className="empty">
            <Feather />
            {!ready
              ? "Loading journal…"
              : filtered
                ? "No matching entries."
                : tab === 1
                  ? "Create a capsule for your future self."
                  : "Start with a new entry."}
          </div>
        )}
        <footer>
          <LockKeyhole />{" "}
          {cloud
            ? "Private journal · Supabase"
            : account
              ? "Private journal · Saved on this computer"
              : "Local preview · Includes sample memories"}{" "}
          <button onClick={() => open(account ? "account" : "login")}>
            {account ? "Account" : "Sign in or register"}
          </button>
        </footer>
      </main>
      <dialog
        ref={dialog}
        onCancel={(ev) => {
          ev.preventDefault();
          close();
        }}
      >
        <button className="close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {modal === "read" && (
          <div className={"reading theme" + entry.theme}>
            <small>{date(entry.created, true)}</small>
            <h2>
              {entry.title} {entry.sticker}
            </h2>
            {entry.locked ? (
              <>
                <LockKeyhole />
                <p>Sealed until {new Date(entry.unlock).toLocaleString()}</p>
                <Clock
                  until={entry.unlock}
                  reload={() => {
                    close();
                    api();
                  }}
                />
              </>
            ) : (
              <>
                <small>
                  {entry.category} · {entry.mood}
                </small>
                <p>{entry.body}</p>
                {entry.media.map((m, i) => (
                  <Attachment key={i} src={m} />
                ))}
                {preview ? (
                  <button className="primary" onClick={() => open("register")}>
                    Create your journal
                  </button>
                ) : (
                  <button
                    className="primary"
                    onClick={() => open("edit", entry)}
                  >
                    <PenLine />
                    Edit entry
                  </button>
                )}
              </>
            )}
          </div>
        )}
        {modal === "edit" && (
          <Editor
            guest={!account}
            initial={entry}
            seal={tab === 1 && !entry.id}
            busy={busy}
            save={async (e) => {
              if (await api("save", { entry: e })) {
                reset();
                go(e.unlock > Date.now() ? 1 : 0);
              }
            }}
            remove={() => {
              if (confirm("Delete this entry permanently?"))
                api("delete", { entry: { id: entry.id } });
            }}
          />
        )}
        {modal === "account" && (
          <div className="reading">
            <h2>My account</h2>
            <p>{account}</p>
            <Reminder identity={reminderId} settings write={() => {}} />
            <p>
              {cloud
                ? "Your journal and attachments are stored in Supabase."
                : "Your diary and backups are stored on this computer."}
            </p>
            <button
              className="primary"
              disabled={busy}
              onClick={() => api("logout")}
            >
              <LogOut />
              Sign out
            </button>
          </div>
        )}
        {["login", "register"].includes(modal) && (
          <form
            onSubmit={(v) => {
              v.preventDefault();
              api(modal, Object.fromEntries(new FormData(v.currentTarget)));
            }}
          >
            <h2>{modal === "login" ? "Sign in" : "Create account"}</h2>
            <p>
              {cloud
                ? "Sign in to keep your own private journal. Sample entries stay in the preview."
                : "Local accounts save a separate private journal on this computer. Preview entries stay in the guest session."}
            </p>
            <label>
              Email
              <input name="email" type="email" required autoComplete="email" />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                required
                minLength={8}
                placeholder="At least 8 characters"
                autoComplete={
                  modal === "login" ? "current-password" : "new-password"
                }
              />
            </label>
            <button className="primary" disabled={busy}>
              {modal === "login" ? "Sign in" : "Register"}
            </button>
            <button
              type="button"
              onClick={() => open(modal === "login" ? "register" : "login")}
            >
              {modal === "login" ? "Create account" : "Back to sign in"}
            </button>
          </form>
        )}
        {modal && error && <p role="alert">{error}</p>}
      </dialog>
    </>
  );
}
