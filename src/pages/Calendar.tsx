import type { Entry } from "../types/Entry";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { fmt, moods, pending } from "../utils/journal";

export function CalendarIntro() {
  return (
    <>
      <small lang="ja">思い出の暦</small>
      <h1>Memory calendar</h1>
      <div>Choose a day to revisit your memories.</div>
    </>
  );
}

export function Calendar({
  entries,
  month,
  move,
  date,
  pick,
}: {
  entries: Entry[];
  month: Date;
  move: (month: Date) => void;
  date: string;
  pick: (day: string) => void;
}) {
  return (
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
          const d = fmt(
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
  );
}
