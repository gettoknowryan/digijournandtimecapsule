import type { Entry } from "@/types/Entry";
import type { ReactNode } from "react";
import { Trash2, Printer } from "lucide-react";
import { LetterReader } from "@/features/capsules/LetterReader";
import { MemoryArt } from "@/components/common/Illustration";
import { moods } from "@/utils/journal";
export function Memory({
  entry,
  media,
  begin,
  edit,
  remove,
}: {
  entry: Entry;
  media: ReactNode;
  begin: () => void;
  edit: () => void;
  remove: () => Promise<void>;
}) {
  return (
    <div className="memory">
      {entry.unlock && entry.revealed ? (
        <LetterReader key={entry.id} entry={entry} />
      ) : (
        <>
          <h2>
            {entry.title} {entry.sticker}
          </h2>
          <span className="tag">{moods[entry.mood]}</span>
          {entry.photo && <MemoryArt src={entry.photo} variant="cover" />}
          <p className="body">{entry.body}</p>
        </>
      )}
      {entry.sketch && <img className="drawing" src={entry.sketch} />}{" "}
      {entry.transcript && <blockquote>{entry.transcript}</blockquote>}
      {media}
      {entry.unlock && entry.revealed && (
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
