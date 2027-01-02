import type { Entry } from "@/types/Entry";
import type { ReactNode } from "react";
import { Trash2, Printer } from "lucide-react";
import { LetterReader } from "@/features/capsules/LetterReader";
import { MemoryArt } from "@/components/common/Illustration";
import { moods } from "@/utils/journal";
export function Memory({
  e,
  media,
  begin,
  edit,
  remove,
}: {
  e: Entry;
  media: ReactNode;
  begin: () => void;
  edit: () => void;
  remove: () => Promise<void>;
}) {
  return (
    <div className="memory">
      {e.unlock && e.revealed ? (
        <LetterReader key={e.id} entry={e} />
      ) : (
        <>
          <h2>
            {e.title} {e.sticker}
          </h2>
          <span className="tag">{moods[e.mood]}</span>
          {e.photo && <MemoryArt src={e.photo} variant="cover" />}
          <p className="body">{e.body}</p>
        </>
      )}
      {e.sketch && <img className="drawing" src={e.sketch} />}{" "}
      {e.transcript && <blockquote>{e.transcript}</blockquote>}
      {media}
      {e.unlock && e.revealed && (
        <button className="replay" onClick={begin}>
          Replay opening
        </button>
      )}
      <div className="row footer">
        <button aria-label="Delete" onClick={remove}>
          <Trash2 />
        </button>
        <button onClick={() => window.print()}>
          <Printer />
          Print / PDF
        </button>
        <button className="primary" onClick={edit}>
          Edit entry
        </button>
      </div>
    </div>
  );
}
