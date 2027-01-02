import { Page, pages } from "@/constants/pages";
import { Navigation } from "@/components/layout/Navigation";
import { Memory } from "@/features/diary/Memory";
import { SealedLetter } from "@/features/capsules/SealedLetter";
import { filterEntries } from "@/utils/filterEntries";
import { finishOf, finishes } from "@/features/capsules/finish";
import { defaultUnlock } from "@/constants/limits";
import { demo, type Profile } from "@/services/auth";
import { EntryEditor } from "@/features/diary/EntryEditor";
import { useCapture } from "@/hooks/useCapture";
import { Opening } from "@/features/capsules/Opening";
import { Account, Heading, Letter } from "@/components/common/Stationery";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Avatar } from "@/components/common/Avatar";
import { Auth, Brand } from "@/features/auth/Auth";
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
  const nameKey = "tomoniName" + user.id;
  const plusKey = "tomoniPlus" + user.id;
  const [page, setPage] = useState<number>(Page.Diary);
  const [list, setList] = useState(false);
  const [status, setStatus] = useState(0);
  const [filter, setFilter] = useState(-1);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [playing, setPlaying] = useState(false);
  const [editing, setEditing] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [name, setName] = useState(localStorage[nameKey] || user.name);
  const [month, setMonth] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [plus, setPlus] = useState(localStorage[plusKey] === "true");
  const [draw, setDraw] = useState(false);
  const [, tick] = useState(0);
  const { entries, save } = useJournal(user, setError);
  const used = entries.reduce((n, entry) => n + size(entry), 0);
  const ready = entries.filter((a) => pending(a) && !locked(a)).length;

  useEffect(() => {
    const id = setInterval(() => tick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const dialog = useRef<HTMLDialogElement>(null);
  const recording = useCapture(entry, setEntry, dialog, setError);

  function navigate(nextPage: number) {
    window.scrollTo(0, 0);
    setPage(nextPage);
    setStatus(0);
    setFilter(-1);
    setQuery("");
    setSearchOpen(false);
    setDate("");
    setProfileOpen(false);
  }

  function display(entry: Entry, write = false) {
    setProfileOpen(false);
    setDraw(!!entry.sketch);
    recording.transcribe(false);
    setError("");
    setEntry(entry);
    setEditing(write);
    dialog.current?.showModal();
  }

  function patch(changes: Partial<Entry>) {
    setEntry((old) => old && { ...old, ...changes });
  }

  function close() {
    setPlaying(false);
    recording.stopCapture();
    dialog.current?.close();
    setEntry(null);
    setError("");
  }
  const { matching, visible } = filterEntries(entries, {
    page,
    month,
    date,
    filter,
    query,
    status,
  });
  const completing = useRef(false);

  async function reveal() {
    if (!entry || locked(entry) || completing.current) return;
    completing.current = true;
    const letter = { ...entry, revealed: true };
    const saved =
      entry.revealed ||
      (await save(entries.map((t) => (t.id === entry.id ? letter : t))));
    if (saved) setEntry((old) => (old?.id === entry.id ? letter : old));
    setPlaying(false);
    completing.current = false;
  }

  function begin() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      void reveal();
      return;
    }
    setPlaying(true);
    dialog.current?.scrollTo(0, 0);
  }
  const media =
    entry?.media &&
    (entry.media.startsWith("data:audio") ? (
      <audio controls src={entry.media} />
    ) : (
      <video controls src={entry.media} />
    ));
  return (
    <>
      <header>
        <div className="bar">
          <button className="logo" onClick={() => navigate(Page.Diary)}>
            <Brand />
          </button>
          <Navigation page={page} ready={ready} navigate={navigate} />
          <div className="actions">
            <button
              aria-label="Search"
              onClick={() => {
                setSearchOpen(!searchOpen);
                setQuery("");
                setProfileOpen(false);
              }}
            >
              <Search />
            </button>
            <button
              aria-label="Profile"
              onClick={() => setProfileOpen(!profileOpen)}
            >
              <Avatar guest={!user.id} name={name} />
              <ChevronDown size={16} />
            </button>
          </div>
          {profileOpen && (
            <Account
              guest={!user.id}
              logout={logout}
              name={name}
              rename={(n) => {
                localStorage[nameKey] = n;
                setName(n);
              }}
              used={used}
              close={() => setProfileOpen(false)}
              plus={plus}
              upgrade={(b) => {
                localStorage[plusKey] = String(b);
                setPlus(b);
              }}
            />
          )}
        </div>
      </header>
      <main data-section={pages[page].section}>
        <section className={"hero scene" + page}>
          <Cover page={page} />
          <div className="intro">
            {page === Page.Diary && <DiaryIntro name={name} />}
            {page === Page.Calendar && <CalendarIntro />}
            {page === Page.Capsules && (
              <CapsulesIntro entries={entries} ready={ready} />
            )}
            {page === Page.Bookmarks && <BookmarksIntro entries={entries} />}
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
                    ...(page === Page.Capsules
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
              {page === Page.Capsules ? "New capsule" : "New entry"}
            </button>
          </div>
        </section>
        {page === Page.Calendar && (
          <Calendar
            entries={entries}
            month={month}
            move={setMonth}
            date={date}
            pick={setDate}
          />
        )}
        <div className="tools">
          <span className="flower" aria-hidden="true">
            ✿
          </span>
          <h2>{page === Page.Calendar && date ? date : pages[page].heading}</h2>
          <label className="select">
            <select
              aria-label="Filter by mood"
              value={filter}
              onChange={(ev) => setFilter(+ev.target.value)}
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
                onClick={() => setList(!!i)}
              >
                <Icon />
              </button>
            ))}
          </div>
        </div>
        {page === Page.Capsules && (
          <LetterTabs
            matching={matching}
            status={status}
            setStatus={setStatus}
          />
        )}
        {searchOpen && (
          <input
            className="search"
            placeholder="Search unlocked entries…"
            autoFocus
            value={query}
            onChange={(ev) => setQuery(ev.target.value)}
          />
        )}
        {!visible.length && (
          <div className="empty">
            <Letter />
            <h3>
              {page === Page.Capsules && status
                ? "No " + statuses[status].toLowerCase() + " letters"
                : query || filter !== -1
                  ? "No matching entries"
                  : page === Page.Bookmarks
                    ? "Keep a memory close"
                    : "No entries here yet"}
            </h3>
            <p>
              {page === Page.Capsules && status ? (
                <button className="outline" onClick={() => setStatus(0)}>
                  Show all letters
                </button>
              ) : query || filter !== -1 ? (
                "Try another word or mood."
              ) : page === Page.Bookmarks ? (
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
        {!entry && error}
      </main>
      <dialog
        ref={dialog}
        onCancel={close}
        className={
          editing
            ? "writing"
            : entry && pending(entry)
              ? "reading twilight"
              : "reading"
        }
      >
        {entry && (
          <div
            className={
              "sheet " +
              (entry.theme || "") +
              (entry.unlock ? " correspondence" : "")
            }
          >
            <Heading
              close={close}
              text={
                editing
                  ? entry.unlock
                    ? "Letter to tomorrow"
                    : "Diary studio"
                  : pending(entry)
                    ? "Time capsule"
                    : entry.unlock
                      ? "A letter from the past"
                      : "Diary entry"
              }
              jp={
                editing
                  ? "日記を書く"
                  : entry.unlock
                    ? "未来への手紙"
                    : "思い出"
              }
            />
            <div className="pad">
              {playing ? (
                <Opening
                  photo={entry.photo}
                  finishIndex={finishOf(entry)}
                  title={entry.title}
                  body={entry.body}
                  finish={reveal}
                />
              ) : (
                <>
                  <small>{fmt(entry.id)}</small>
                  {pending(entry) && !editing ? (
                    <SealedLetter entry={entry} begin={begin} close={close} />
                  ) : editing ? (
                    <EntryEditor
                      draw={draw}
                      setDraw={setDraw}
                      entry={entry}
                      entries={entries}
                      used={used}
                      plus={plus}
                      media={media}
                      patch={patch}
                      warn={setError}
                      save={save}
                      navigate={navigate}
                      close={close}
                      recording={recording}
                    />
                  ) : (
                    <Memory
                      entry={entry}
                      media={media}
                      begin={begin}
                      edit={() => setEditing(true)}
                      remove={async () => {
                        if (
                          confirm("Delete this entry?") &&
                          (await save(entries.filter((t) => t.id !== entry.id)))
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
  const [user, setUser] = useState<Profile | null>(() =>
    sessionStorage.tomoniDemo && !location.hash ? demo : null,
  );

  function enter(profile: Profile | null) {
    if (profile && !profile.id) sessionStorage.tomoniDemo = "1";
    else sessionStorage.removeItem("tomoniDemo");
    if (location.hash)
      history.replaceState(null, "", location.href.split("#")[0]);
    document.title = "Tomoni · My Diary";
    window.scrollTo(0, 0);
    setUser(profile);
  }
  return user ? (
    <App user={user} logout={() => enter(null)} />
  ) : (
    <Auth enter={enter} />
  );
}
createRoot(document.getElementById("root")!).render(<Root />);
