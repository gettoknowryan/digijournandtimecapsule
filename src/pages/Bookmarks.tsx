import type { Entry } from "../types/Entry";

export function BookmarksIntro({ entries }: { entries: Entry[] }) {
  return (
    <>
      <small lang="ja">しおり</small>
      <h1>Bookmarks</h1>
      <div>{entries.filter((e) => e.star).length + " saved memories"}</div>
    </>
  );
}
