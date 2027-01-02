import { Page, pages } from "@/constants/pages";
import { BookOpen, CalendarDays, Hourglass, Bookmark } from "lucide-react";
const icons = {
  [Page.Diary]: BookOpen,
  [Page.Calendar]: CalendarDays,
  [Page.Capsules]: Hourglass,
  [Page.Bookmarks]: Bookmark,
};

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
      {pages.map(({ id, label, japanese }) => {
        const Icon = icons[id];
        return (
          <button
            key={id}
            className={page === id ? "active" : ""}
            onClick={() => navigate(id)}
          >
            <Icon />
            <span>{label}</span>
            {id === Page.Capsules && ready > 0 && (
              <i className="notice" aria-label="Capsule ready" />
            )}
            <span className="jp" lang="ja">
              {japanese}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
