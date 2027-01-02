import { useEffect, useRef } from "react";
import { openingScene } from "./openingScene";
import { prepareOpening, renderOpening, restoreCardSize } from "./renderer";
declare const PHOTO_SCENES: string;
export function Opening({
  finishIndex = 0,
  photo = "",
  title,
  body,
  finish,
}: {
  title: string;
  body: string;
  finishIndex?: number;
  photo?: string;
  finish: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    done = useRef(false),
    callback = useRef(finish);
  callback.current = finish;
  function complete() {
    if (!done.current) {
      done.current = true;
      callback.current();
    }
  }
  useEffect(() => {
    const canvas = ref.current!,
      host = canvas.parentElement!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) {
      complete();
      return;
    }
    let frameId = 0,
      start = 0,
      stage: ReturnType<typeof openingScene> | undefined;
    const ctx = canvas.getContext("2d")!;
    function run(time: number) {
      if (done.current) return;
      if (!start) start = time;
      const t = (time - start) / 1000;
      if (t > (stage ? 9.65 : 5) || motion.matches) {
        complete();
        return;
      }
      if (stage) {
        stage.pose(t);
        renderOpening(stage.scene, stage.cam, ctx);
      }
      frameId = requestAnimationFrame(run);
    }
    let cancelled = false;
    const panel = photo.match(/^assets\/(?:jp)?([0-5])\.jpg$/);
    const image = photo ? new Image() : undefined;
    if (image) image.src = panel ? PHOTO_SCENES : photo;
    Promise.allSettled([
      image?.decode(),
      document.fonts.load("500 53px Caveat, Yomogi", body.slice(0, 800)),
      document.fonts.load("600 72px Caveat, Yomogi", title),
    ]).then(() => {
      if (cancelled || done.current) return;
      try {
        if (prepareOpening())
          stage = openingScene(
            title,
            body,
            finishIndex,
            image?.naturalWidth ? image : undefined,
            panel ? Number(panel[1]) : undefined,
          );
      } catch {}
      if (!stage) host.classList.add("paperFallback");
      frameId = requestAnimationFrame(run);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      stage?.dispose();
      restoreCardSize();
    };
  }, [title, body, finishIndex, photo]);
  return (
    <div className="opening" role="status" aria-label="Opening your letter">
      <canvas ref={ref} width="960" height="800" aria-hidden />
      <div className="fallbackSheet" aria-hidden>
        {photo ? (
          <img alt="Enclosed photo" src={photo} />
        ) : (
          <>
            <strong>{title}</strong>
            <p>{body}</p>
          </>
        )}
      </div>
      <button type="button" className="outline" onClick={complete}>
        Skip animation
      </button>
    </div>
  );
}
