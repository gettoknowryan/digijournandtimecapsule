import { MB, dayMs } from "@/constants/limits";
import type { Entry } from "@/types/Entry";
export const day = dayMs,
  today = new Date(),
  fmt = (
    n: number,
    opts: Intl.DateTimeFormatOptions = {
      month: "short",
      day: "numeric",
      year: "numeric",
    },
  ) => new Date(n).toLocaleDateString("en-US", opts);
export const moods = ["Peaceful", "Happy", "Dreamy", "Grateful", "Reflective"];
export const statuses = ["All letters", "Sealed", "Ready", "Opened"];
export const statusOf = (e: Entry) => (e.revealed ? 3 : locked(e) ? 1 : 2);
export function whenReady(date: number) {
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
export const pending = (e: Entry) => !!e.unlock && !e.revealed;
export function size(e: Entry) {
  return [e.media, e.photo, e.sketch].reduce(
    (n, s) => n + (s?.startsWith("data:") ? (s.length * 0.75) / MB : 0),
    0,
  );
}
export const locked = (e: Entry) => (e.unlock || 0) > Date.now();
