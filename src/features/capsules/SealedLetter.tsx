import type { Entry } from "@/types/Entry";
import { fmt, locked } from "@/utils/journal";
import Capsule from "./Capsule";
import { Countdown } from "./Countdown";
import { finishOf } from "./finish";
export function SealedLetter({
  entry,
  begin,
  close,
}: {
  entry: Entry;
  begin: () => void;
  close: () => void;
}) {
  return (
    <div className="sealed">
      <div className="chestDetail">
        <Capsule
          preview
          finish={finishOf(entry)}
          ready={!locked(entry)}
          date={fmt(entry.unlock!)}
        />
      </div>
      {locked(entry) ? (
        <>
          <p>
            {new Date(entry.unlock!).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}{" "}
            · Local time
          </p>
          <Countdown date={entry.unlock!} />
          <button className="outline" onClick={close}>
            Close letter
          </button>
        </>
      ) : (
        <>
          <h2>Your letter is here</h2>
          <p>Written on {fmt(entry.id)}</p>
          <button className="primary" onClick={begin}>
            Open letter
          </button>
        </>
      )}
    </div>
  );
}
