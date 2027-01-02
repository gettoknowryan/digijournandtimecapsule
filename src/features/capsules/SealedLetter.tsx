import type { Entry } from "@/types/Entry";
import { fmt, locked } from "@/utils/journal";
import Capsule from "./Capsule";
import { Countdown } from "./Countdown";
import { finishOf } from "./finish";
export function SealedLetter({
  e,
  begin,
  close,
}: {
  e: Entry;
  begin: () => void;
  close: () => void;
}) {
  return (
    <div className="sealed">
      <div className="chestDetail">
        <Capsule
          preview
          finish={finishOf(e)}
          ready={!locked(e)}
          date={fmt(e.unlock!)}
        />
      </div>
      {locked(e) ? (
        <>
          <p>
            {new Date(e.unlock!).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}{" "}
            · Local time
          </p>
          <Countdown date={e.unlock!} />
          <button className="outline" onClick={close}>
            Close letter
          </button>
        </>
      ) : (
        <>
          <h2>Your letter is here</h2>
          <p>Written on {fmt(e.id)}</p>
          <button className="primary" onClick={begin}>
            Open letter
          </button>
        </>
      )}
    </div>
  );
}
