import { useEffect, useRef } from "react";
import { loaded } from "./Pigment";
import { frame } from "./renderer";

export default function Capsule({
  ready,
  date,
  preview = false,
  finish = 0,
  collection = false,
}: {
  ready: boolean;
  date: string;
  preview?: boolean;
  finish?: number;
  collection?: boolean;
}) {
  const showReady = ready;
  ready = ready && !preview;
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!,
      parent = el.parentElement!;
    let decoded = false,
      active = true;
    function paint(t: number) {
      const y = 0.32 + t,
        x = ready ? 0.31 : 0.36,
        scale = ready ? 0.706 : 1;
      const dx = 1.23 * Math.sin(y) * scale,
        dy =
          (ready ? -0.93 : -0.14) -
          scale * (0.11 * Math.cos(x) + 1.23 * Math.cos(y) * Math.sin(x));
      const tag = parent.querySelector<HTMLElement>(".nameplate")!;
      tag.style.left = 50 + (dx * 100) / 7.3 + "%";
      tag.style.top = 50 - (dy * 100) / 4.106 + "%";
      tag.style.transform =
        "translate(-50%, -50%) scale(" +
        scale +
        ") matrix(" +
        [Math.cos(y), -Math.sin(x) * Math.sin(y), 0, Math.cos(x), 0, 0].join(
          ",",
        ) +
        ")";
      if (!decoded) return;
      const pic = frame(ready, t, finish);
      if (!pic) return;
      const ctx = el.getContext("2d")!;
      ctx.clearRect(0, 0, 800, 450);
      ctx.drawImage(pic, 0, 0);
      el.hidden = false;
    }
    paint(0);
    let id = 0;
    loaded
      .then(() => {
        if (!active) return;
        decoded = true;
        paint(0);
        if (
          !el.hidden &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          parent.addEventListener("pointermove", move);
          parent.addEventListener("pointerleave", leave);
        }
      })
      .catch(() => {
        el.hidden = true;
      });

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = parent.getBoundingClientRect();
      cancelAnimationFrame(id);
      id = requestAnimationFrame(() =>
        paint((0.5 - (e.clientX - r.left) / r.width) * 0.29),
      );
    };
    const leave = () => {
      cancelAnimationFrame(id);
      paint(0);
    };

    return () => {
      active = false;
      cancelAnimationFrame(id);
      parent.removeEventListener("pointermove", move);
      parent.removeEventListener("pointerleave", leave);
    };
  }, [ready, finish]);
  return (
    <span
      data-finish={finish}
      className={"vessel " + (ready ? "opened" : "closed")}
    >
      {" "}
      <canvas aria-hidden ref={ref} hidden width="800" height="450" />
      <span className="nameplate">
        {collection ? (
          !showReady && <span aria-label={"Opens " + date}>{date}</span>
        ) : (
          <>
            <strong>
              {showReady ? "Ready to open" : "Sealed time capsule"}
            </strong>
            <span>{showReady ? "Open your letter" : "Opens " + date}</span>
          </>
        )}
      </span>
    </span>
  );
}
