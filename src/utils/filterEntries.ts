import type { Entry } from "@/types/Entry";
import { fmt, pending, statusOf } from "./journal";
export function filterEntries(
  entries: Entry[],
  {
    page,
    month,
    date,
    filter,
    query,
    status,
  }: {
    page: number;
    month: Date;
    date: string;
    filter: number;
    query: string;
    status: number;
  },
) {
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
  return { matching, visible };
}
