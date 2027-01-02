import type { Entry } from "@/types/Entry";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { MemoryArt } from "@/components/common/Illustration";
import { moods } from "@/utils/journal";

export function LetterReader({ entry }: { entry: Entry }) {
  const [back, showPhoto] = useState(Boolean(entry.photo));
  const reader = useRef<HTMLDivElement>(null);
  function turn() {
    showPhoto(!back);
    const dialog = reader.current?.closest("dialog");
    if (dialog) dialog.scrollTop = 0;
  }
  return (
    <div className="letterReader" ref={reader} data-back={back}>
      <div className="turnSheet">
        <div className="letterPaper letterFront" aria-hidden={back}>
          <h2>{entry.title}</h2>
          <p className="body">{entry.body}</p>
        </div>
        {entry.photo && (
          <div className="letterPaper letterBack" aria-hidden={!back}>
            <figure>
              {entry.photo.startsWith("assets/") ? (
                <MemoryArt src={entry.photo} variant="keepsakePhoto" />
              ) : (
                <img src={entry.photo} alt="Photo enclosed with the letter" />
              )}
              <figcaption>{entry.title}</figcaption>
            </figure>
          </div>
        )}
      </div>
      <div className="turnControls">
        <span className="tag">
          {moods[entry.mood]} {entry.sticker}
        </span>
        {entry.photo && (
          <button type="button" className="turnButton" onClick={turn}>
            {back ? (
              <>
                Read letter
                <ChevronRight size={17} />
              </>
            ) : (
              <>
                <ChevronLeft size={17} />
                Back to photo
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
