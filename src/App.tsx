import Capsule, { Opening, finishes } from "./components/Capsule";
import { Account, Heading, Letter, Recording, Sketch } from "./components/Stationery";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Auth,
  Avatar,
  Brand,
  demo,
  type Profile,
} from "./components/Auth";
import {
  BookOpen,
  CalendarDays,
  Hourglass,
  Search,
  ChevronDown,
  Feather,
  Bookmark,
  LayoutGrid,
  List,
  X,
  ImagePlus,
  Mic,
  Video,
  Square,
  Trash2,
  Printer,
  PenLine,
} from "lucide-react";
import { Cover, MemoryArt } from "./components/Illustration";
import type { Entry } from "./types/Entry";
import { useJournal } from "./hooks/useJournal";
import { day, today, fmt, moods, statuses, statusOf, pending, locked, size } from "./utils/journal";
import { EntryGrid, faces, finishOf } from "./components/EntryGrid";
import { Countdown } from "./components/Countdown";
import { LetterReader } from "./components/LetterReader";
import { DiaryIntro } from "./pages/Diary";
import { Calendar, CalendarIntro } from "./pages/Calendar";
import { CapsulesIntro, LetterTabs } from "./pages/TimeCapsules";
import { BookmarksIntro } from "./pages/Bookmarks";

const pages = ["My Diary", "Calendar", "Time Capsules", "Bookmarks"],
  icons = [BookOpen, CalendarDays, Hourglass, Bookmark];

function App({ user, logout }: { user: Profile; logout: () => void }) {
  const nameKey = "tomoniName" + user.id,
    plusKey = "tomoniPlus" + user.id;
  const [page, go] = useState(0),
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
  const { entries, save } = useJournal(user, warn);
  const used = entries.reduce((n, e) => n + size(e), 0);
  const ready = entries.filter((a) => pending(a) && !locked(a)).length;
  useEffect(() => {
    const id = setInterval(() => tick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const dialog = useRef<HTMLDialogElement>(null),
    recorder = useRef<MediaRecorder | null>(null),
    preview = useRef<HTMLVideoElement>(null);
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
            {page === 0 && <DiaryIntro name={name} />}
            {page === 1 && <CalendarIntro />}
            {page === 2 && <CapsulesIntro entries={entries} ready={ready} />}
            {page === 3 && <BookmarksIntro entries={entries} />}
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
          <Calendar entries={entries} month={month} move={move} date={date} pick={pick} />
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
          <LetterTabs matching={matching} status={status} setStatus={setStatus} />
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
        <EntryGrid list={list} visible={visible} entries={entries} page={page} display={display} save={save} />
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
