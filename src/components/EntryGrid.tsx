import type { Entry } from "../types/Entry";
import { Bookmark, BookOpen, Hourglass, Mail, Cloud, Smile, Moon, Heart, Sun } from "lucide-react";
import Capsule, { finishes } from "./Capsule";
import { MemoryArt } from "./Illustration";
import { fmt, locked, moods, pending, statusOf, whenReady } from "../utils/journal";

export const faces = [Cloud, Smile, Moon, Heart, Sun];
export const finishOf = (e: Entry) =>
  e.finish ?? Math.floor(e.id / 86400000) % finishes.length;

export function EntryGrid({ list, visible, entries, page, display, save }: {
  list: boolean;
  visible: Entry[];
  entries: Entry[];
  page: number;
  display: (entry: Entry) => void;
  save: (entries: Entry[]) => Promise<boolean>;
}) {
  return (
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
  );
}
