import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Heart,
  PenLine,
  BookOpen,
} from "lucide-react";
import { Entry, moods, faces } from "./model";
import { isMovie, isPhoto, Memory } from "./Memory";

function Bouquet() {
  return (
    <svg viewBox="0 0 300 310" aria-hidden="true" className="bouquet">
      {[
        [86, 127, 28],
        [145, 75, 39],
        [222, 108, 33],
        [199, 168, 22],
        [107, 191, 18],
      ].map(([x, y, r], i) => (
        <g key={x}>
          <path
            d={`M156 285 Q${x} 209 ${x} ${y}`}
            stroke="#73805a"
            strokeWidth="3"
            fill="none"
          />
          <path
            d={`M${x + (156 - x) * 0.4} 226 q${i % 2 ? 45 : -44} -10 ${i % 2 ? 49 : -54} -54 q${i % 2 ? -46 : 42} 15 ${i % 2 ? -49 : 54} 54`}
            fill={i % 2 ? "#77865c" : "#a2ac76"}
          />
          <g transform={`translate(${x},${y}) rotate(${i * 16})`}>
            {Array.from({ length: 11 }, (_, k) => (
              <ellipse
                key={k}
                cy={-r * 0.72}
                rx={r * 0.23}
                ry={r * 0.56}
                transform={`rotate(${(k * 360) / 11})`}
                fill={i % 2 ? "#fffdf3" : "#ee9271"}
                stroke={i % 2 ? "#e1ceb0" : "#db805e"}
              />
            ))}
            <circle
              r={r * 0.39}
              fill="#e9af45"
              stroke="#b77939"
              strokeDasharray="2 3"
            />
          </g>
        </g>
      ))}
      <path
        d="M150 253q-65-42-43-8q18 19 43 8q51-45 41-13q-4 15-41 13l-28 39m28-39 34 36"
        fill="none"
        stroke="#b85339"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}
function Leaf({ e, left }: { e: Entry; left: boolean }) {
  const photo = e.media.find(isPhoto);
  const recordings = e.media
    .filter((m) => !isPhoto(m))
    .sort((a, b) => Number(isMovie(b)) - Number(isMovie(a)));
  const film = recordings.some(isMovie);
  const [compact, setCompact] = useState(
    () => window.matchMedia("(max-width:740px),(max-aspect-ratio:4/5)").matches,
  );
  useEffect(() => {
    const mq = window.matchMedia("(max-width:740px),(max-aspect-ratio:4/5)");
    const change = () => setCompact(mq.matches);
    mq.addEventListener("change", change);
    return () => mq.removeEventListener("change", change);
  }, []);
  const players = recordings.map((m, i) => <Memory key={i} src={m} />);
  const date = new Date(e.created);
  return (
    <div className={"leaf " + (left ? "verso" : "recto") + " paper" + e.theme}>
      {left ? (
        <div className={recordings.length ? "collection" : "plain-scrap"}>
          {!film && (
            <div className="scrap">
              <div className="snapshot">
                {photo ? (
                  <img src={photo} alt="Journal photograph" />
                ) : (
                  <Bouquet />
                )}
                <div>
                  {date.toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </div>
              </div>
              <span className="souvenir">
                {e.sticker || <Heart fill="currentColor" />}
              </span>
            </div>
          )}
          {!compact && players}
        </div>
      ) : (
        <div className="writing">
          <small>
            {date.toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </small>
          <h2>{e.title}</h2>
          <div className="byline">
            {faces[moods.indexOf(e.mood)]} {e.mood} · {e.category} {e.sticker}
          </div>
          {compact && players}
          {photo && (compact || film) && (
            <div
              className="pocket-photo memory-photo"
              style={{ backgroundImage: "url(" + photo + ")" }}
            />
          )}
          <p>{e.body}</p>
          {e.media
            .filter((m) => isPhoto(m) && m !== photo)
            .map((m, i) => (
              <img key={i} src={m} alt="Journal attachment" />
            ))}
          <div className="flourish">
            <Heart />
          </div>
        </div>
      )}
    </div>
  );
}
export default function DiaryBook({
  initial,
  entries,
  preview,
  edit,
}: {
  initial: Entry;
  entries: Entry[];
  preview: boolean;
  edit: (e: Entry) => void;
}) {
  const [pages] = useState(() => {
    const open = entries.filter((e) => !e.locked);
    return open.some((e) => e.id === initial.id) ? open : [initial];
  });
  const [index, setIndex] = useState(() =>
    pages.findIndex((e) => e.id === initial.id),
  );
  const [motion, animate] = useState<"open" | "next" | "back" | null>("open");
  const current = pages[index];
  const step = (n: number) => (index + n + pages.length) % pages.length;
  const next = pages[step(1)],
    previous = pages[step(-1)];
  function turn(direction: "next" | "back") {
    if (pages.length < 2 || motion === "next" || motion === "back") return;
    animate(direction);
  }
  useEffect(() => {
    if (!motion) return;
    const finish = () => {
      if (motion !== "open")
        setIndex(
          (i) =>
            (i + (motion === "next" ? 1 : -1) + pages.length) % pages.length,
        );
      animate(null);
    };
    const timer = setTimeout(
      finish,
      matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : motion === "open"
          ? 1050
          : 640,
    );
    return () => clearTimeout(timer);
  }, [motion, pages.length]);
  useEffect(() => {
    function key(ev: KeyboardEvent) {
      if ((ev.target as Element)?.closest(".memory-player,video,audio,input"))
        return;
      if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
        ev.preventDefault();
        turn(ev.key === "ArrowRight" ? "next" : "back");
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <div className="reader">
      <div className="book-heading">
        <BookOpen /> {preview ? "Sample journal" : "My journal"}
      </div>
      <div className="perspective">
        <div
          className={
            "volume " +
            (motion || "rest") +
            (pages.length > 1 ? " flippable" : "")
          }
          onClick={(event) => {
            if (
              (event.target as Element).closest(
                ".memory-player,audio,video,button,input",
              ) ||
              window.getSelection()?.toString()
            )
              return;
            turn("next");
          }}
        >
          <div className="binding" />
          <div className="sheet left-side">
            <Leaf
              key={motion === "back" ? previous.id : current.id}
              e={motion === "back" ? previous : current}
              left
            />
          </div>
          <div className="sheet right-side">
            <Leaf
              key={motion === "next" ? next.id : current.id}
              e={motion === "next" ? next : current}
              left={false}
            />
          </div>
          {motion && (
            <div className="turning" key={motion} aria-hidden="true" inert>
              <div className="face front">
                {motion === "open" ? (
                  <div className="book-cover">
                    <div>
                      <Heart />
                      <strong>My Journal</strong>
                      <em>Tomoni</em>
                    </div>
                  </div>
                ) : (
                  <Leaf
                    e={motion === "back" ? previous : current}
                    left={false}
                  />
                )}
              </div>
              <div className="face reverse">
                <Leaf e={motion === "next" ? next : current} left />
              </div>
            </div>
          )}
        </div>
      </div>
      <div className="book-controls">
        <button
          aria-label="Previous page"
          disabled={pages.length < 2}
          onClick={() => turn("back")}
        >
          <ChevronLeft />
        </button>
        <span aria-live="polite">
          {" "}
          {index + 1} / {pages.length}
        </span>
        <button
          aria-label="Next page"
          disabled={pages.length < 2}
          onClick={() => turn("next")}
        >
          <ChevronRight />
        </button>
        <button
          className="book-edit"
          disabled={motion === "next" || motion === "back"}
          onClick={() => edit(current)}
        >
          <PenLine />
          {preview ? "Create your journal" : "Edit entry"}
        </button>
      </div>
      {pages.length > 1 && (
        <div className="turn-hint">Click the book to turn the page</div>
      )}
    </div>
  );
}
