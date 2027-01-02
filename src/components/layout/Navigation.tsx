import { BookOpen, CalendarDays, Hourglass, Bookmark } from "lucide-react";
const pages = ["My Diary", "Calendar", "Time Capsules", "Bookmarks"],
  icons = [BookOpen, CalendarDays, Hourglass, Bookmark];

export function Navigation({
  page,
  ready,
  navigate,
}: {
  page: number;
  ready: number;
  navigate: (index: number) => void;
}) {
  return (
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
  );
}
