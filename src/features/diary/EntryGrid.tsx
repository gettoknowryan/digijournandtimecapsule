import { Page } from "@/constants/pages";
import { finishOf } from "@/features/capsules/finish";
import type { Entry } from "@/types/Entry";
import {
  Bookmark,
  BookOpen,
  Hourglass,
  Mail,
  Cloud,
  Smile,
  Moon,
  Heart,
  Sun,
} from "lucide-react";
import Capsule, { finishes } from "@/features/capsules/Capsule";
import { MemoryArt } from "@/components/common/Illustration";
import {
  fmt,
  locked,
  moods,
  pending,
  statusOf,
  whenReady,
} from "@/utils/journal";

export const faces = [Cloud, Smile, Moon, Heart, Sun];

export function EntryGrid({
  list,
  visible,
  entries,
  page,
  display,
  save,
}: {
  list: boolean;
  visible: Entry[];
  entries: Entry[];
  page: number;
  display: (entry: Entry) => void;
  save: (entries: Entry[]) => Promise<boolean>;
}) {
  return (
    <div className={list ? "grid list" : "grid"}>
      {visible.map((entry) => {
        const Face = faces[entry.mood];
        return (
          <article
            key={entry.id}
            className={
              (entry.theme || "") +
              (pending(entry) || page === Page.Capsules ? " folded" : "")
            }
            data-state={page === Page.Capsules ? statusOf(entry) : undefined}
          >
            <button className="card" onClick={() => display(entry)}>
              <div className="photo">
                {pending(entry) || page === Page.Capsules ? (
                  <Capsule
                    finish={finishOf(entry)}
                    collection={page === Page.Capsules}
                    ready={!locked(entry)}
                    date={fmt(entry.unlock!)}
                  />
                ) : entry.photo ? (
                  <MemoryArt src={entry.photo} />
                ) : (
                  <BookOpen size={48} />
                )}{" "}
                {page !== Page.Capsules && !pending(entry) && entry.sticker}
              </div>
              {page === Page.Capsules ? (
                <div className="letterInfo">
                  <h3>
                    {entry.revealed || entry.publicTitle
                      ? entry.title
                      : finishes[finishOf(entry)].name + " capsule"}
                  </h3>
                  <div className="letterStatus">
                    {locked(entry) ? (
                      <Hourglass size={14} />
                    ) : (
                      <Mail size={15} />
                    )}
                    {locked(entry)
                      ? whenReady(entry.unlock!)
                      : entry.revealed
                        ? "Opened"
                        : "Ready to read"}
                  </div>
                </div>
              ) : (
                !pending(entry) && (
                  <div className="copy">
                    <div className="meta">
                      {fmt(entry.id)}
                      <span className={"m" + entry.mood}>
                        <Face />
                        {moods[entry.mood]}
                      </span>
                    </div>
                    <h3>{entry.title}</h3>
                    <p>{entry.body || entry.transcript || "View memory"}</p>
                  </div>
                )
              )}
            </button>
            {!pending(entry) && (
              <button
                aria-label={entry.star ? "Remove bookmark" : "Bookmark"}
                className="star"
                onClick={() =>
                  save(
                    entries.map((item) =>
                      item === entry ? { ...item, star: !item.star } : item,
                    ),
                  )
                }
              >
                <Bookmark fill={entry.star ? "currentColor" : "none"} />
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
}
