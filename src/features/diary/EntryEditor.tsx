import { defaultUnlock, minuteMs, storageLimitMB } from "@/constants/limits";
import { finishOf } from "@/features/capsules/finish";
import { type ReactNode } from "react";
import { X, ImagePlus, Mic, Video, Square, PenLine } from "lucide-react";
import { Recording, Sketch } from "@/components/common/Stationery";
import { MemoryArt } from "@/components/common/Illustration";
import { faces } from "@/features/diary/EntryGrid";
import { finishes } from "@/features/capsules/Capsule";
import type { useCapture } from "@/hooks/useCapture";
import type { Entry } from "@/types/Entry";
import { locked, moods, size } from "@/utils/journal";
type EditorProps = {
  draw: boolean;
  setDraw: (state: boolean) => void;
  e: Entry;
  entries: Entry[];
  used: number;
  plus: boolean;
  media: ReactNode;
  patch: (p: Partial<Entry>) => void;
  warn: (message: string) => void;
  save: (data: Entry[]) => Promise<boolean>;
  navigate: (page: number) => void;
  close: () => void;
  recording: ReturnType<typeof useCapture>;
};
export function EntryEditor({
  draw,
  setDraw,
  e,
  entries,
  used,
  plus,
  media,
  patch,
  warn,
  save,
  navigate,
  close,
  recording,
}: EditorProps) {
  const {
    record,
    speech,
    transcribe,
    reading,
    recorder,
    preview,
    attach,
    capture,
  } = recording;

  return (
    <form
      onSubmit={async (ev) => {
        ev.preventDefault();
        const old = entries.find((t) => t.id === e.id);
        if (
          size(e) > size(old || { ...e, media: "", photo: "", sketch: "" }) &&
          used + size(e) - (old ? size(old) : 0) > storageLimitMB(plus)
        )
          return warn(
            "Media limit reached. Remove an attachment or review plans in your profile.",
          );
        if (!e.title.trim()) return warn("Add a title first.");
        if (
          e.unlock &&
          e.unlock <= Date.now() &&
          !entries.find((a) => a.id === e.id)?.unlock
        )
          return warn("Choose a future time.");
        if (
          await save(
            [e, ...entries.filter((a) => a.id !== e.id)].sort(
              (a, b) => b.id - a.id,
            ),
          )
        ) {
          navigate(e.unlock ? 2 : 0);
          close();
        }
      }}
    >
      <div className="studio">
        <div className="writingpage">
          <input
            className="title"
            placeholder="Entry title"
            required
            value={e.title}
            onChange={(ev) => patch({ title: ev.target.value })}
          />
          <textarea
            placeholder="Write your thoughts…"
            value={e.body}
            onChange={(ev) => patch({ body: ev.target.value })}
          />
          {e.sticker && <div className="decal">{e.sticker}</div>}
          {draw && (
            <Sketch src={e.sketch} change={(sketch) => patch({ sketch })} />
          )}
          {e.photo && (
            <button type="button" onClick={() => patch({ photo: "" })}>
              <MemoryArt src={e.photo} variant="thumb" />
              Remove photo
            </button>
          )}
          {record && record !== "Waiting" && <Recording kind={record} />}
          <video
            autoPlay
            muted
            playsInline
            hidden={record !== "Video"}
            ref={preview}
          />
          {media}
          {e.media && (
            <button type="button" onClick={() => patch({ media: "" })}>
              Remove recording
            </button>
          )}
          <div className="row attach">
            <label>
              <ImagePlus />
              Attach
              <input
                hidden
                type="file"
                accept="image/*,audio/*,video/*"
                onChange={(ev) => {
                  const f = ev.target.files?.[0];
                  if (f) attach(f);
                  ev.target.value = "";
                }}
              />
            </label>
            {record ? (
              <button
                type="button"
                disabled={record === "Waiting"}
                onClick={() => recorder.current?.stop()}
              >
                <Square />
                {record === "Waiting" ? "Waiting" : "Stop recording"}
              </button>
            ) : (
              <>
                <button type="button" onClick={() => capture(false)}>
                  <Mic />
                  Voice
                </button>
                <button type="button" onClick={() => capture(true)}>
                  <Video />
                  Video
                </button>
              </>
            )}
            <button type="button" onClick={() => setDraw(!draw)}>
              <PenLine />
              {draw ? "Hide sketch" : "Doodle"}
            </button>
          </div>
          <label className="dictate">
            <input
              type="checkbox"
              checked={speech}
              disabled={!!record}
              onChange={(ev) => transcribe(ev.target.checked)}
            />{" "}
            Live transcript during recording
          </label>
          {speech && (
            <p className="note">Your browser may process speech online.</p>
          )}
          {(speech || e.transcript !== undefined || e.media) && (
            <textarea
              className="transcript"
              placeholder="Transcript preview · edit or type here"
              value={e.transcript || ""}
              onChange={(ev) => patch({ transcript: ev.target.value })}
            />
          )}
        </div>
        <aside>
          <small>気分 · Mood</small>
          <div className="moodchoices">
            {moods.map((m, i) => {
              const Face = faces[i];
              return (
                <button
                  key={m}
                  type="button"
                  title={m}
                  aria-label={m}
                  className={e.mood === i ? "chosen" : ""}
                  onClick={() => patch({ mood: i })}
                >
                  <Face />
                </button>
              );
            })}
          </div>
          <p className="note">{moods[e.mood]}</p>
          <small>便箋 · Stationery</small>
          <select
            aria-label="Theme"
            value={e.theme || ""}
            onChange={(ev) => patch({ theme: ev.target.value })}
          >
            <option value="">Polaroid Stories</option>
            <option value="letters">Letters to Tomorrow</option>
            <option value="retro">Retro Slambook</option>
          </select>
          <small>シール · Stickers</small>
          <div className="stickers">
            {[
              "🌸",
              "🍵",
              "🗻",
              "🎐",
              "🍁",
              ...(plus ? ["🎏", "🍡", "🎎", "🏮"] : []),
              "",
            ].map((s) => (
              <button
                type="button"
                key={s}
                aria-label={s || "Remove sticker"}
                className={s && s === e.sticker ? "chosen" : ""}
                onClick={() => patch({ sticker: s })}
              >
                {s || <X />}
              </button>
            ))}
          </div>
          {!entries.find((a) => a.id === e.id)?.unlock && (
            <>
              <label className="seal">
                <input
                  type="checkbox"
                  checked={!!e.unlock}
                  onChange={(ev) =>
                    patch({
                      unlock: ev.target.checked
                        ? defaultUnlock(Date.now())
                        : undefined,
                    })
                  }
                />{" "}
                Seal as a time capsule
              </label>
              {e.unlock && (
                <>
                  <fieldset className="finishPicker">
                    <legend>Wood finish</legend>
                    {finishes.map((f, i) => (
                      <button
                        type="button"
                        key={f.name}
                        aria-pressed={finishOf(e) === i}
                        onClick={() => patch({ finish: i })}
                      >
                        <i style={{ backgroundColor: f.wood }} />
                        {f.name}
                      </button>
                    ))}
                  </fieldset>
                  <label className="seal">
                    <input
                      type="checkbox"
                      checked={!!e.publicTitle}
                      onChange={(ev) =>
                        patch({
                          publicTitle: ev.target.checked,
                        })
                      }
                    />{" "}
                    Show title before opening
                  </label>
                  <input
                    aria-label="Unlock time"
                    type="datetime-local"
                    required
                    defaultValue={new Date(
                      e.unlock -
                        new Date(e.unlock).getTimezoneOffset() * minuteMs,
                    )
                      .toISOString()
                      .slice(0, 16)}
                    onChange={(ev) =>
                      patch({
                        unlock: new Date(ev.target.value).getTime() || -1,
                      })
                    }
                  />
                  <p>
                    Demo only. The lock uses this device’s clock and local data.
                  </p>
                </>
              )}
            </>
          )}
          <button className="primary" disabled={!!record || reading}>
            {e.unlock && locked(e) ? "Seal capsule" : "Save entry"}
          </button>
        </aside>
      </div>
    </form>
  );
}
