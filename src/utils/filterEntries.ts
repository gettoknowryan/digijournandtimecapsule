import { Page } from "@/constants/pages";
import type { Entry } from "@/types/Entry";
import { fmt, pending, statusOf } from "./journal";

type EntryFilters = {
  page: number;
  month: Date;
  date: string;
  filter: number;
  query: string;
  status: number;
};

const monthFormat: Intl.DateTimeFormatOptions = {
  month: "long",
  year: "numeric",
};

export function filterEntries(entries: Entry[], filters: EntryFilters) {
  const { page, month, date, filter: mood, query, status } = filters;
  const selectedMonth =
    page === Page.Calendar ? fmt(+month, monthFormat) : null;
  const search = query.toLowerCase();

  function belongsToPage(entry: Entry) {
    switch (page) {
      case Page.Capsules:
        return !!entry.unlock;
      case Page.Bookmarks:
        return entry.star;
      case Page.Calendar:
        return (
          fmt(entry.id, monthFormat) === selectedMonth &&
          (!date || fmt(entry.id) === date)
        );
      default:
        return !entry.unlock;
    }
  }

  const matching = entries.filter((entry) => {
    if (!belongsToPage(entry)) return false;
    // Filtering by a hidden word or mood could give away a sealed letter.
    if (pending(entry)) return mood === -1 && !search;
    if (mood !== -1 && entry.mood !== mood) return false;
    if (!search) return true;
    const text = [entry.title, entry.body, entry.transcript ?? ""].join(" ");
    return text.toLowerCase().includes(search);
  });

  // Tab counts use the full set of matches, including the other tabs.
  const visible =
    page === Page.Capsules && status
      ? matching.filter((entry) => statusOf(entry) === status)
      : matching;

  return { matching, visible };
}
