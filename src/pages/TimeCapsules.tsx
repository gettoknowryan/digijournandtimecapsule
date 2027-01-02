import type { Entry } from "../types/Entry";
import { locked, statuses, statusOf } from "../utils/journal";

export function CapsulesIntro({
  entries,
  ready,
}: {
  entries: Entry[];
  ready: number;
}) {
  return (
    <>
      <small lang="ja">未来への手紙</small>
      <h1>Time capsules</h1>
      <div>
        {ready
          ? ready +
            " ready to open · " +
            entries.filter(locked).length +
            " sealed"
          : "Letters to your future self."}
      </div>
    </>
  );
}

export function LetterTabs({
  matching,
  status,
  setStatus,
}: {
  matching: Entry[];
  status: number;
  setStatus: (status: number) => void;
}) {
  return (
    <div className="letterTabs" role="group" aria-label="Letter status">
      {statuses.map((label, i) => (
        <button
          key={label}
          aria-pressed={status === i}
          onClick={() => setStatus(i)}
        >
          {label}
          <span>
            {i
              ? matching.filter((a) => statusOf(a) === i).length
              : matching.length}
          </span>
        </button>
      ))}
    </div>
  );
}
