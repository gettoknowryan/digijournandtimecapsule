import Capsule, { Opening, finishes } from "./Capsule";
import { Account, Heading, Letter, Recording, Sketch } from "./Stationery";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Auth,
  Avatar,
  Brand,
  demo,
  loadJournal,
  saveJournal,
  type Profile,
} from "./Auth";
import {
  BookOpen,
  CalendarDays,
  Hourglass,
  Search,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Feather,
  Bookmark,
  LayoutGrid,
  List,
  Smile,
  Sun,
  Cloud,
  Heart,
  Moon,
  X,
  ImagePlus,
  Mic,
  Video,
  Square,
  Mail,
  Trash2,
  Printer,
  PenLine,
} from "lucide-react";
import { Cover, MemoryArt } from "./Illustration";

const day = 86400000,
  today = new Date(),
  fmt = (
    n: number,
    opts: Intl.DateTimeFormatOptions = {
      month: "short",
      day: "numeric",
      year: "numeric",
    },
  ) => new Date(n).toLocaleDateString("en-US", opts);
const moods = ["Peaceful", "Happy", "Dreamy", "Grateful", "Reflective"],
  faces = [Cloud, Smile, Moon, Heart, Sun];
const pages = ["My Diary", "Calendar", "Time Capsules", "Bookmarks"],
  icons = [BookOpen, CalendarDays, Hourglass, Bookmark];
type Entry = {
  id: number;
  title: string;
  body: string;
  mood: number;
  photo: string;
  media?: string;
  star?: boolean;
  unlock?: number;
  theme?: string;
  finish?: number;
  publicTitle?: boolean;
  sticker?: string;
  sketch?: string;
  revealed?: boolean;
  transcript?: string;
};
function LetterReader({ entry }: { entry: Entry }) {
  const [back, showPhoto] = useState(Boolean(entry.photo));
  const reader = useRef<HTMLDivElement>(null);
  function turn() {
    showPhoto(!back);
    const dialog = reader.current?.closest("dialog");
    if (dialog) dialog.scrollTop = 0;
  }
  return (
    <div className="letterReader" ref={reader} data-back={back}>
      <div className="turnSheet">
        <div className="letterPaper letterFront" aria-hidden={back}>
          <h2>{entry.title}</h2>
          <p className="body">{entry.body}</p>
        </div>
        {entry.photo && (
          <div className="letterPaper letterBack" aria-hidden={!back}>
            <figure>
              {entry.photo.startsWith("assets/") ? (
                <MemoryArt src={entry.photo} variant="keepsakePhoto" />
              ) : (
                <img src={entry.photo} alt="Photo enclosed with the letter" />
              )}
              <figcaption>{entry.title}</figcaption>
            </figure>
          </div>
        )}
      </div>
      <div className="turnControls">
        <span className="tag">{moods[entry.mood]} {entry.sticker}</span>
        {entry.photo && (
          <button type="button" className="turnButton" onClick={turn}>
            {back ? <>Read letter<ChevronRight size={17}/></> : <><ChevronLeft size={17}/>Back to photo</>}
          </button>
        )}
      </div>
    </div>
  );
}

const samples: Entry[] = [
  "An evening in Gion",
  "First blossoms",
  "Dusk over Fuji",
  "A space of my own",
  "Before the world wakes",
  "Flowers on the way home",
  "Dear future me",
].map((title, i) => ({
  title,
  id: +today - [0, 1, 3, 5, 6, 9, 14][i] * day,
  body: [
    "The lanterns were just coming on as we turned down the little street. I could hear the soft clatter of dishes behind a curtain.",
    "The first sakura opened by the river this morning. We stood under the branches until our tea went cold.",
    "On the train home to Kyoto, the sky turned the softest shade of pink. We stayed until the last bit of light disappeared.",
    "Finally finished setting up my little corner by the window.",
    "I set my alarm early for our walk. Mugi had other plans and fell asleep beside my books.",
    "Stopped by the flower stand after class and picked up a bunch for Mom.",
    "I hope you still take the long way home.",
  ][i],
  mood: [0, 1, 2, 4, 0, 3, 2][i],
  photo: i === 6 ? "" : "assets/" + (i < 3 ? "jp" : "") + i + ".jpg",
  star: i === 1,
  finish: i === 6 ? 1 : undefined,
  unlock: i === 6 ? +today + 30 * day : undefined,
}));
samples.push({
  title: "A letter from spring",
  id: +today - 90 * day,
  body: "Remember the day we took the wrong train and found a whole riverbank in bloom? I hope you still leave room for little detours.",
  photo: "assets/jp1.jpg",
  mood: 3,
  finish: 0,
  unlock: +today - day,
  theme: "letters",
});
const finishOf = (e: Entry) =>
  e.finish ?? Math.floor(e.id / 86400000) % finishes.length;
const statuses = ["All letters", "Sealed", "Ready", "Opened"];
const statusOf = (e: Entry) => (e.revealed ? 3 : locked(e) ? 1 : 2);
function whenReady(date: number) {
  const now = new Date(),
    due = new Date(date);
  const midnight = (d: Date) =>
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = (midnight(due) - midnight(now)) / day;
  return days === 0
    ? "Opens today"
    : days === 1
      ? "Opens tomorrow"
      : "Opens in " + days + " days";
}
const pending = (e: Entry) => !!e.unlock && !e.revealed;
function size(e: Entry) {
  return [e.media, e.photo, e.sketch].reduce(
    (n, s) => n + (s?.startsWith("data:") ? (s.length * 0.75) / 1048576 : 0),
    0,
  );
}
const locked = (e: Entry) => (e.unlock || 0) > Date.now();
function Countdown({ date }: { date: number }) {
  const [now, tick] = useState(Date.now());
  useEffect(() => {
    let timer = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  let s = Math.ceil((date - now) / 1000);
  return (
    <p>
      {s > 0
        ? Math.floor(s / 86400) +
          "d " +
          (Math.floor(s / 3600) % 24) +
          "h " +
          (Math.floor(s / 60) % 60) +
          "m " +
          (s % 60) +
          "s remaining"
        : "Ready to open"}
    </p>
  );
}
function App({ user, logout }: { user: Profile; logout: () => void }) {
  const nameKey = "tomoniName" + user.id,
    plusKey = "tomoniPlus" + user.id;
  const [entries, update] = useState<Entry[]>([]),
    [page, go] = useState(0),
    [list, toggle] = useState(false),
    [status, setStatus] = useState(0),
    [filter, choose] = useState(-1),
    [query, search] = useState(""),
    [finding, find] = useState(false),
    [entry, open] = useState<Entry | null>(null),
    [editing, edit] = useState(false),
    [profile, show] = useState(false),
    [name, rename] = useState(localStorage[nameKey] || user.name),
    [month, move] = useState(
      new Date(today.getFullYear(), today.getMonth(), 1),
    ),
    [date, pick] = useState(""),
    [record, rec] = useState(""),
    [error, warn] = useState("");
  const [plus, upgrade] = useState(localStorage[plusKey] === "true"),
    [draw, setDraw] = useState(false),
    [speech, transcribe] = useState(false),
    [reading, busy] = useState(false),
    [, tick] = useState(0);
  const recognition = useRef<any>(null);
  const used = entries.reduce((n, e) => n + size(e), 0);
  const ready = entries.filter((a) => pending(a) && !locked(a)).length;
  useEffect(() => {
    const id = setInterval(() => tick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const dialog = useRef<HTMLDialogElement>(null),
    recorder = useRef<MediaRecorder | null>(null),
    preview = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    loadJournal(user)
      .then((data) => {
        update(data ?? samples);
        if (!data) return saveJournal(user, samples);
      })
      .catch(() => warn("Can't access local storage."));
  }, []);
  function navigate(i: number) {
    window.scrollTo(0, 0);
    go(i);
    setStatus(0);
    choose(-1);
    search("");
    find(false);
    pick("");
    show(false);
  }
  async function save(data: Entry[]) {
    try {
      await saveJournal(user, data);
      update(data);
      return true;
    } catch {
      warn("Could not save. Check browser storage or try a smaller file.");
      return false;
    }
  }
  function display(e: Entry, write = false) {
    show(false);
    setDraw(!!e.sketch);
    transcribe(false);
    warn("");
    open(e);
    edit(write);
    dialog.current?.showModal();
  }
  function patch(p: Partial<Entry>) {
    open((old) => old && { ...old, ...p });
  }
  const [playing, play] = useState(false);
  function close() {
    play(false);
    if (recorder.current?.state === "recording") recorder.current.stop();
    recognition.current?.abort();
    recognition.current = null;
    dialog.current?.close();
    open(null);
    warn("");
  }
  function attach(file: Blob) {
    if (file.size > 25 * 1024 * 1024) return warn("Choose a file under 25 MB.");
    busy(true);
    warn("");
    let reader = new FileReader(),
      id = entry?.id;
    reader.onloadend = () => busy(false);
    reader.onerror = () => warn("Unable to read file.");
    reader.onload = () =>
      open((old) =>
        old && old.id === id
          ? {
              ...old,
              [file.type.startsWith("image") ? "photo" : "media"]:
                reader.result as string,
            }
          : old,
      );
    reader.readAsDataURL(file);
  }
  async function capture(video: boolean) {
    const owner = preview.current;
    let stream: MediaStream | undefined;
    try {
      rec("Waiting");
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video,
      });
      if (!dialog.current?.open || preview.current !== owner) {
        stream.getTracks().forEach((t) => t.stop());
        rec("");
        return;
      }
      const r = (recorder.current = new MediaRecorder(stream)),
        chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        if (recognition.current)
          try {
            recognition.current.stop();
          } catch {}
        r.stream.getTracks().forEach((t) => t.stop());
        rec("");
        attach(new Blob(chunks, { type: r.mimeType }));
      };
      r.start();
      if (speech) {
        try {
          const api =
            (window as any).SpeechRecognition ||
            (window as any).webkitSpeechRecognition;
          const sr = (recognition.current = new api());
          sr.continuous = true;
          sr.lang = navigator.language;
          sr.onresult = (ev: any) => {
            let text = Array.from(ev.results, (r: any) => r[0].transcript).join(
              " ",
            );
            open((old) =>
              old && old.id === entry?.id ? { ...old, transcript: text } : old,
            );
          };
          sr.onerror = () => {
            if (r.state === "recording")
              warn(
                "Speech recognition unavailable. You can type a transcript below.",
              );
          };
          sr.start();
        } catch {
          warn(
            "Live transcription isn't supported here. Add a transcript manually.",
          );
        }
      }

      rec(video ? "Video" : "Audio");
      if (video && preview.current) preview.current.srcObject = stream;
      setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 60000);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      rec("");
      warn("Recording unavailable. Check device permissions or attach a file.");
    }
  }
  const matching = entries.filter(
    (e) =>
      (page === 2
        ? !!e.unlock
        : page === 3
          ? e.star
          : page === 1
            ? fmt(e.id, { month: "long", year: "numeric" }) ===
                fmt(+month, { month: "long", year: "numeric" }) &&
              (!date || date === fmt(e.id))
            : !e.unlock) &&
      (pending(e)
        ? filter === -1 && !query
        : (filter === -1 || filter === e.mood) &&
          (e.title + " " + e.body + " " + (e.transcript || ""))
            .toLowerCase()
            .includes(query.toLowerCase())),
  );
  const visible =
    page === 2 && status
      ? matching.filter((a) => statusOf(a) === status)
      : matching;
  const e = entry;
  const completing = useRef(false);
  async function reveal() {
    if (!e || locked(e) || completing.current) return;
    completing.current = true;
    const letter = { ...e, revealed: true };
    const saved =
      e.revealed ||
      (await save(entries.map((t) => (t.id === e.id ? letter : t))));
    if (saved) open((old) => (old?.id === e.id ? letter : old));
    play(false);
    completing.current = false;
  }
  function begin() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void reveal();
      return;
    }
    play(true);
    dialog.current?.scrollTo(0, 0);
  }
  const media =
    e?.media &&
    (e.media.startsWith("data:audio") ? (
      <audio controls src={e.media} />
    ) : (
      <video controls src={e.media} />
    ));
  return (
    <>
      <header>
        <div className="bar">
          <button className="logo" onClick={() => navigate(0)}>
            <Brand />
          </button>
          <nav>
            {pages.map((p, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={p}
                  className={page === i ? "active" : ""}
                  onClick={() => navigate(i)}
                >
                  <Icon />
                  <span>{p}</span>
                  {i === 2 && ready > 0 && (
                    <i className="notice" aria-label="Capsule ready" />
                  )}
                  <span className="jp" lang="ja">
                    {["日記", "暦", "タイムカプセル", "しおり"][i]}
                  </span>
                </button>
              );
            })}
          </nav>
          <div className="actions">
            <button
              aria-label="Search"
              onClick={() => {
                find(!finding);
                search("");
                show(false);
              }}
            >
              <Search />
            </button>
            <button aria-label="Profile" onClick={() => show(!profile)}>
              <Avatar guest={!user.id} name={name} />
              <ChevronDown size={16} />
            </button>
          </div>
          {profile && (
            <Account
              guest={!user.id}
              logout={logout}
              name={name}
              rename={(n) => rename((localStorage[nameKey] = n))}
              used={used}
              close={() => show(false)}
              plus={plus}
              upgrade={(b) => {
                localStorage[plusKey] = String(b);
                upgrade(b);
              }}
            />
          )}
        </div>
      </header>
      <main
        data-section={["journal", "calendar", "capsules", "bookmarks"][page]}
      >
        <section className={"hero scene" + page}>
          <Cover page={page} />
          <div className="intro">
            {!page ? (
              <>
                <small>
                  {fmt(+today, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </small>
                <h1>
                  Good{" "}
                  {today.getHours() < 12
                    ? "morning"
                    : today.getHours() < 18
                      ? "afternoon"
                      : "evening"}
                  , {name}.
                </h1>
                <div>What would you like to remember today?</div>
              </>
            ) : (
              <>
                <small lang="ja">
                  {["", "思い出の暦", "未来への手紙", "しおり"][page]}
                </small>
                <h1>
                  {["", "Memory calendar", "Time capsules", "Bookmarks"][page]}
                </h1>
                <div>
                  {page === 1
                    ? "Choose a day to revisit your memories."
                    : page === 2
                      ? ready
                        ? ready +
                          " ready to open · " +
                          entries.filter(locked).length +
                          " sealed"
                        : "Letters to your future self."
                      : entries.filter((e) => e.star).length +
                        " saved memories"}
                </div>
              </>
            )}
            <button
              className="primary"
              onClick={() =>
                display(
                  {
                    id: Date.now(),
                    title: "",
                    body: "",
                    photo: "",
                    mood: 0,
                    ...(page === 2
                      ? {
                          theme: "letters",
                          finish:
                            entries.filter((a) => a.unlock).length %
                            finishes.length,
                          unlock:
                            Math.floor((Date.now() + day) / 60000) * 60000,
                        }
                      : {}),
                  },
                  true,
                )
              }
            >
              <Feather />
              {page === 2 ? "New capsule" : "New entry"}
            </button>
          </div>
        </section>
        {page === 1 && (
          <section className="calendar">
            <div>
              <button
                aria-label="Previous month"
                onClick={() => {
                  move(new Date(month.getFullYear(), month.getMonth() - 1));
                  pick("");
                }}
              >
                <ChevronLeft />
              </button>
              <button onClick={() => pick("")}>
                {fmt(+month, { month: "long", year: "numeric" })}
              </button>
              <button
                aria-label="Next month"
                onClick={() => {
                  move(new Date(month.getFullYear(), month.getMonth() + 1));
                  pick("");
                }}
              >
                <ChevronRight />
              </button>
            </div>
            {"SMTWTFS".split("").map((s, i) => (
              <b key={i}>{s}</b>
            ))}
            {Array.from(
              {
                length: new Date(
                  month.getFullYear(),
                  month.getMonth() + 1,
                  0,
                ).getDate(),
              },
              (_, i) => {
                let d = fmt(
                  +new Date(month.getFullYear(), month.getMonth(), i + 1),
                );
                return (
                  <button
                    key={i}
                    style={{
                      gridColumn: i === 0 ? month.getDay() + 1 : undefined,
                    }}
                    className={
                      date === d
                        ? "selected"
                        : entries.some((a) => fmt(a.id) === d)
                          ? "marked"
                          : ""
                    }
                    onClick={() => pick(date === d ? "" : d)}
                  >
                    {i + 1}
                    <span className="dots">
                      {entries
                        .filter((a) => fmt(a.id) === d)
                        .slice(0, 3)
                        .map((a) => (
                          <i
                            key={a.id}
                            title={pending(a) ? "Capsule" : moods[a.mood]}
                            className={pending(a) ? "caps" : "m" + a.mood}
                          />
                        ))}
                    </span>
                  </button>
                );
              },
            )}
          </section>
        )}
        <div className="tools">
          <span className="flower" aria-hidden="true">
            ✿
          </span>
          <h2>
            {page === 0
              ? "Recent entries"
              : page === 1
                ? date || "Month entries"
                : page === 2
                  ? "My letters"
                  : "Saved entries"}
          </h2>
          <label className="select">
            <select
              aria-label="Filter by mood"
              value={filter}
              onChange={(ev) => choose(+ev.target.value)}
            >
              <option value={-1}>All moods</option>
              {moods.map((m, i) => (
                <option key={m} value={i}>
                  {m}
                </option>
              ))}
            </select>
            <ChevronDown size={16} />
          </label>
          <div className="switch">
            {[LayoutGrid, List].map((Icon, i) => (
              <button
                key={i}
                aria-label={i ? "List view" : "Grid view"}
                className={list === !!i ? "selected" : ""}
                onClick={() => toggle(!!i)}
              >
                <Icon />
              </button>
            ))}
          </div>
        </div>
        {page === 2 && (
          <div className="letterTabs" role="group" aria-label="Letter status">
            {statuses.map((label, i) => (
              <button
                key={label}
                aria-pressed={status === i}
                onClick={() => setStatus(i)}
              >
                {label}
                <span>
                  {i
                    ? matching.filter((a) => statusOf(a) === i).length
                    : matching.length}
                </span>
              </button>
            ))}
          </div>
        )}
        {finding && (
          <input
            className="search"
            placeholder="Search unlocked entries…"
            autoFocus
            value={query}
            onChange={(ev) => search(ev.target.value)}
          />
        )}
        {!visible.length && (
          <div className="empty">
            <Letter />
            <h3>
              {page === 2 && status
                ? "No " + statuses[status].toLowerCase() + " letters"
                : query || filter !== -1
                  ? "No matching entries"
                  : page === 3
                    ? "Keep a memory close"
                    : "No entries here yet"}
            </h3>
            <p>
              {page === 2 && status ? (
                <button className="outline" onClick={() => setStatus(0)}>
                  Show all letters
                </button>
              ) : query || filter !== -1 ? (
                "Try another word or mood."
              ) : page === 3 ? (
                "Tap the bookmark on a diary card to save it here."
              ) : (
                "Start a new memory or choose another day."
              )}
            </p>
          </div>
        )}
        <div className={list ? "grid list" : "grid"}>
          {visible.map((a) => {
            const Face = faces[a.mood];
            return (
              <article
                key={a.id}
                className={
                  (a.theme || "") + (pending(a) || page === 2 ? " folded" : "")
                }
                data-state={page === 2 ? statusOf(a) : undefined}
              >
                <button className="card" onClick={() => display(a)}>
                  <div className="photo">
                    {pending(a) || page === 2 ? (
                      <Capsule
                        finish={finishOf(a)}
                        collection={page === 2}
                        ready={!locked(a)}
                        date={fmt(a.unlock!)}
                      />
                    ) : a.photo ? (
                      <MemoryArt src={a.photo} />
                    ) : (
                      <BookOpen size={48} />
                    )}{" "}
                    {page !== 2 && !pending(a) && a.sticker}
                  </div>
                  {page === 2 ? (
                    <div className="letterInfo">

                      <h3>
                        {a.revealed || a.publicTitle
                          ? a.title
                          : finishes[finishOf(a)].name + " capsule"}
                      </h3>
                      <div className="letterStatus">
                        {locked(a) ? (
                          <Hourglass size={14} />
                        ) : (
                          <Mail size={15} />
                        )}
                        {locked(a)
                          ? whenReady(a.unlock!)
                          : a.revealed
                            ? "Opened"
                            : "Ready to read"}
                      </div>
                    </div>
                  ) : (
                    !pending(a) && (
                      <div className="copy">
                        <div className="meta">
                          {fmt(a.id)}
                          <span className={"m" + a.mood}>
                            <Face />
                            {moods[a.mood]}
                          </span>
                        </div>
                        <h3>{a.title}</h3>
                        <p>{a.body || a.transcript || "View memory"}</p>
                      </div>
                    )
                  )}
                </button>
                {!pending(a) && (
                  <button
                    aria-label={a.star ? "Remove bookmark" : "Bookmark"}
                    className="star"
                    onClick={() =>
                      save(
                        entries.map((t) =>
                          t === a ? { ...t, star: !t.star } : t,
                        ),
                      )
                    }
                  >
                    <Bookmark fill={a.star ? "currentColor" : "none"} />
                  </button>
                )}
              </article>
            );
          })}
        </div>
        {!e && error}
      </main>
      <dialog
        ref={dialog}
        onCancel={close}
        className={
          editing ? "writing" : e && pending(e) ? "reading twilight" : "reading"
        }
      >
        {e && (
          <div
            className={
              "sheet " + (e.theme || "") + (e.unlock ? " correspondence" : "")
            }
          >
            <Heading
              close={close}
              text={
                editing
                  ? e.unlock
                    ? "Letter to tomorrow"
                    : "Diary studio"
                  : pending(e)
                    ? "Time capsule"
                    : e.unlock
                      ? "A letter from the past"
                      : "Diary entry"
              }
              jp={editing ? "日記を書く" : e.unlock ? "未来への手紙" : "思い出"}
            />
            <div className="pad">
              {playing ? (
                <Opening
                  photo={e.photo}
                  finishIndex={finishOf(e)}
                  title={e.title}
                  body={e.body}
                  finish={reveal}
                />
              ) : (
                <>
                  <small>{fmt(e.id)}</small>
                  {pending(e) && !editing ? (
                    <div className="sealed">
                      <div className="chestDetail">
                        <Capsule
                          preview
                          finish={finishOf(e)}
                          ready={!locked(e)}
                          date={fmt(e.unlock!)}
                        />
                      </div>
                      {locked(e) ? (
                        <>
                          <p>
                            {new Date(e.unlock!).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            · Local time
                          </p>
                          <Countdown date={e.unlock!} />
                          <button className="outline" onClick={close}>
                            Close letter
                          </button>
                        </>
                      ) : (
                        <>
                          <h2>Your letter is here</h2>
                          <p>Written on {fmt(e.id)}</p>
                          <button className="primary" onClick={begin}>
                            Open letter
                          </button>
                        </>
                      )}
                    </div>
                  ) : editing ? (
                    <form
                      onSubmit={async (ev) => {
                        ev.preventDefault();
                        const old = entries.find((t) => t.id === e.id);
                        if (
                          size(e) >
                            size(
                              old || { ...e, media: "", photo: "", sketch: "" },
                            ) &&
                          used + size(e) - (old ? size(old) : 0) >
                            (plus ? 500 : 100)
                        )
                          return warn(
                            "Media limit reached. Remove an attachment or review plans in your profile.",
                          );
                        if (!e.title.trim()) return warn("Add a title first.");
                        if (
                          e.unlock &&
                          e.unlock <= Date.now() &&
                          !entries.find((a) => a.id === e.id)?.unlock
                        )
                          return warn("Choose a future time.");
                        if (
                          await save(
                            [e, ...entries.filter((a) => a.id !== e.id)].sort(
                              (a, b) => b.id - a.id,
                            ),
                          )
                        ) {
                          navigate(e.unlock ? 2 : 0);
                          close();
                        }
                      }}
                    >
                      <div className="studio">
                        <div className="writingpage">
                          <input
                            className="title"
                            placeholder="Entry title"
                            required
                            value={e.title}
                            onChange={(ev) => patch({ title: ev.target.value })}
                          />
                          <textarea
                            placeholder="Write your thoughts…"
                            value={e.body}
                            onChange={(ev) => patch({ body: ev.target.value })}
                          />
                          {e.sticker && (
                            <div className="decal">{e.sticker}</div>
                          )}
                          {draw && (
                            <Sketch
                              src={e.sketch}
                              change={(sketch) => patch({ sketch })}
                            />
                          )}
                          {e.photo && (
                            <button
                              type="button"
                              onClick={() => patch({ photo: "" })}
                            >
                              <MemoryArt src={e.photo} variant="thumb" />
                              Remove photo
                            </button>
                          )}
                          {record && record !== "Waiting" && (
                            <Recording kind={record} />
                          )}
                          <video
                            autoPlay
                            muted
                            playsInline
                            hidden={record !== "Video"}
                            ref={preview}
                          />
                          {media}
                          {e.media && (
                            <button
                              type="button"
                              onClick={() => patch({ media: "" })}
                            >
                              Remove recording
                            </button>
                          )}
                          <div className="row attach">
                            <label>
                              <ImagePlus />
                              Attach
                              <input
                                hidden
                                type="file"
                                accept="image/*,audio/*,video/*"
                                onChange={(ev) => {
                                  let f = ev.target.files?.[0];
                                  if (f) attach(f);
                                  ev.target.value = "";
                                }}
                              />
                            </label>
                            {record ? (
                              <button
                                type="button"
                                disabled={record === "Waiting"}
                                onClick={() => recorder.current?.stop()}
                              >
                                <Square />
                                {record === "Waiting"
                                  ? "Waiting"
                                  : "Stop recording"}
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => capture(false)}
                                >
                                  <Mic />
                                  Voice
                                </button>
                                <button
                                  type="button"
                                  onClick={() => capture(true)}
                                >
                                  <Video />
                                  Video
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => setDraw(!draw)}
                            >
                              <PenLine />
                              {draw ? "Hide sketch" : "Doodle"}
                            </button>
                          </div>
                          <label className="dictate">
                            <input
                              type="checkbox"
                              checked={speech}
                              disabled={!!record}
                              onChange={(ev) => transcribe(ev.target.checked)}
                            />{" "}
                            Live transcript during recording
                          </label>
                          {speech && (
                            <p className="note">
                              Your browser may process speech online.
                            </p>
                          )}
                          {(speech ||
                            e.transcript !== undefined ||
                            e.media) && (
                            <textarea
                              className="transcript"
                              placeholder="Transcript preview · edit or type here"
                              value={e.transcript || ""}
                              onChange={(ev) =>
                                patch({ transcript: ev.target.value })
                              }
                            />
                          )}
                        </div>
                        <aside>
                          <small>気分 · Mood</small>
                          <div className="moodchoices">
                            {moods.map((m, i) => {
                              const Face = faces[i];
                              return (
                                <button
                                  key={m}
                                  type="button"
                                  title={m}
                                  aria-label={m}
                                  className={e.mood === i ? "chosen" : ""}
                                  onClick={() => patch({ mood: i })}
                                >
                                  <Face />
                                </button>
                              );
                            })}
                          </div>
                          <p className="note">{moods[e.mood]}</p>
                          <small>便箋 · Stationery</small>
                          <select
                            aria-label="Theme"
                            value={e.theme || ""}
                            onChange={(ev) => patch({ theme: ev.target.value })}
                          >
                            <option value="">Polaroid Stories</option>
                            <option value="letters">Letters to Tomorrow</option>
                            <option value="retro">Retro Slambook</option>
                          </select>
                          <small>シール · Stickers</small>
                          <div className="stickers">
                            {[
                              "🌸",
                              "🍵",
                              "🗻",
                              "🎐",
                              "🍁",
                              ...(plus ? ["🎏", "🍡", "🎎", "🏮"] : []),
                              "",
                            ].map((s) => (
                              <button
                                type="button"
                                key={s}
                                aria-label={s || "Remove sticker"}
                                className={s && s === e.sticker ? "chosen" : ""}
                                onClick={() => patch({ sticker: s })}
                              >
                                {s || <X />}
                              </button>
                            ))}
                          </div>
                          {!entries.find((a) => a.id === e.id)?.unlock && (
                            <>
                              <label className="seal">
                                <input
                                  type="checkbox"
                                  checked={!!e.unlock}
                                  onChange={(ev) =>
                                    patch({
                                      unlock: ev.target.checked
                                        ? Math.floor(
                                            (Date.now() + day) / 60000,
                                          ) * 60000
                                        : undefined,
                                    })
                                  }
                                />{" "}
                                Seal as a time capsule
                              </label>
                              {e.unlock && (
                                <>
                                  <fieldset className="finishPicker">
                                    <legend>Wood finish</legend>
                                    {finishes.map((f, i) => (
                                      <button
                                        type="button"
                                        key={f.name}
                                        aria-pressed={finishOf(e) === i}
                                        onClick={() => patch({ finish: i })}
                                      >
                                        <i
                                          style={{ backgroundColor: f.wood }}
                                        />
                                        {f.name}
                                      </button>
                                    ))}
                                  </fieldset>
                                  <label className="seal">
                                    <input
                                      type="checkbox"
                                      checked={!!e.publicTitle}
                                      onChange={(ev) =>
                                        patch({
                                          publicTitle: ev.target.checked,
                                        })
                                      }
                                    />{" "}
                                    Show title before opening
                                  </label>
                                  <input
                                    aria-label="Unlock time"
                                    type="datetime-local"
                                    required
                                    defaultValue={new Date(
                                      e.unlock -
                                        new Date(e.unlock).getTimezoneOffset() *
                                          60000,
                                    )
                                      .toISOString()
                                      .slice(0, 16)}
                                    onChange={(ev) =>
                                      patch({
                                        unlock:
                                          new Date(ev.target.value).getTime() ||
                                          -1,
                                      })
                                    }
                                  />
                                  <p>
                                    Demo only. The lock uses this device’s clock
                                    and local data.
                                  </p>
                                </>
                              )}
                            </>
                          )}
                          <button
                            className="primary"
                            disabled={!!record || reading}
                          >
                            {e.unlock && locked(e)
                              ? "Seal capsule"
                              : "Save entry"}
                          </button>
                        </aside>
                      </div>
                    </form>
                  ) : (
                    <div className="memory">
                      {e.unlock && e.revealed ? (
                        <LetterReader key={e.id} entry={e} />
                      ) : (
                        <>
                          <h2>{e.title} {e.sticker}</h2>
                          <span className="tag">{moods[e.mood]}</span>
                          {e.photo && <MemoryArt src={e.photo} variant="cover" />}
                          <p className="body">{e.body}</p>
                        </>
                      )}
                      {e.sketch && <img className="drawing" src={e.sketch} />}{" "}
                      {e.transcript && <blockquote>{e.transcript}</blockquote>}
                      {media}
                      {e.unlock && e.revealed && (
                        <button className="replay" onClick={begin}>
                          Replay opening
                        </button>
                      )}
                      <div className="row footer">
                        <button
                          aria-label="Delete"
                          onClick={async () => {
                            if (
                              confirm("Delete this entry?") &&
                              (await save(entries.filter((t) => t.id !== e.id)))
                            )
                              close();
                          }}
                        >
                          <Trash2 />
                        </button>
                        <button onClick={() => window.print()}>
                          <Printer />
                          Print / PDF
                        </button>
                        <button className="primary" onClick={() => edit(true)}>
                          Edit entry
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
              {error && <p role="alert">{error}</p>}
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
function Root() {
  const [user, change] = useState<Profile | null>(() =>
    sessionStorage.tomoniDemo && !location.hash ? demo : null,
  );
  function enter(profile: Profile | null) {
    if (profile && !profile.id) sessionStorage.tomoniDemo = "1";
    else sessionStorage.removeItem("tomoniDemo");
    if (location.hash)
      history.replaceState(null, "", location.href.split("#")[0]);
    document.title = "Tomoni · My Diary";
    window.scrollTo(0, 0);
    change(profile);
  }
  return user ? (
    <App user={user} logout={() => enter(null)} />
  ) : (
    <Auth enter={enter} />
  );
}
createRoot(document.getElementById("root")!).render(<Root />);
