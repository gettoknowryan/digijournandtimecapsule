import { Navigation } from "@/components/layout/Navigation";
import { Memory } from "@/features/diary/Memory";
import { SealedLetter } from "@/features/capsules/SealedLetter";
import { filterEntries } from "@/utils/filterEntries";
import { finishOf } from "@/features/capsules/finish";
import { defaultUnlock } from "@/constants/limits";
import { demo, type Profile } from "@/services/auth";
import { EntryEditor } from "@/features/diary/EntryEditor";
import { useCapture } from "@/hooks/useCapture";
import { Opening, finishes } from "@/features/capsules/Capsule";
import { Account, Heading, Letter } from "@/components/common/Stationery";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Auth, Avatar, Brand } from "@/features/auth/Auth";
import { Search, ChevronDown, Feather, LayoutGrid, List } from "lucide-react";
import { Cover } from "@/components/common/Illustration";
import type { Entry } from "@/types/Entry";
import { useJournal } from "@/hooks/useJournal";
import {
  today,
  fmt,
  moods,
  statuses,
  pending,
  locked,
  size,
} from "@/utils/journal";
import { EntryGrid } from "@/features/diary/EntryGrid";
import { DiaryIntro } from "@/features/diary/Diary";
import { Calendar, CalendarIntro } from "@/features/calendar/Calendar";
import { CapsulesIntro, LetterTabs } from "@/features/capsules/TimeCapsules";
import { BookmarksIntro } from "@/features/bookmarks/Bookmarks";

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
    [error, warn] = useState("");
  const [plus, upgrade] = useState(localStorage[plusKey] === "true"),
    [draw, setDraw] = useState(false),
    [, tick] = useState(0);
  const { entries, save } = useJournal(user, warn);
  const used = entries.reduce((n, e) => n + size(e), 0);
  const ready = entries.filter((a) => pending(a) && !locked(a)).length;
  useEffect(() => {
    const id = setInterval(() => tick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const recording = useCapture(entry, open, dialog, warn);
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
    recording.transcribe(false);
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
    recording.stopCapture();
    dialog.current?.close();
    open(null);
    warn("");
  }
  const { matching, visible } = filterEntries(entries, {
    page,
    month,
    date,
    filter,
    query,
    status,
  });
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
          <Navigation page={page} ready={ready} navigate={navigate} />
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
                          unlock: defaultUnlock(Date.now()),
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
          <Calendar
            entries={entries}
            month={month}
            move={move}
            date={date}
            pick={pick}
          />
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
          <LetterTabs
            matching={matching}
            status={status}
            setStatus={setStatus}
          />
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
        <EntryGrid
          list={list}
          visible={visible}
          entries={entries}
          page={page}
          display={display}
          save={save}
        />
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
                    <SealedLetter e={e} begin={begin} close={close} />
                  ) : editing ? (
                    <EntryEditor
                      draw={draw}
                      setDraw={setDraw}
                      e={e}
                      entries={entries}
                      used={used}
                      plus={plus}
                      media={media}
                      patch={patch}
                      warn={warn}
                      save={save}
                      navigate={navigate}
                      close={close}
                      recording={recording}
                    />
                  ) : (
                    <Memory
                      e={e}
                      media={media}
                      begin={begin}
                      edit={() => edit(true)}
                      remove={async () => {
                        if (
                          confirm("Delete this entry?") &&
                          (await save(entries.filter((t) => t.id !== e.id)))
                        )
                          close();
                      }}
                    />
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
