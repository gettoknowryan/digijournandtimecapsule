import { storageLimitMB } from "@/constants/limits";
import { Avatar } from "@/features/auth/Auth";
import { useState, useRef, useEffect } from "react";
import {
  X,
  Check,
  Eraser,
  Undo2,
  HardDrive,
  Flower2,
  LockKeyhole,
} from "lucide-react";

export function Letter({ ready = false }: { ready?: boolean }) {
  return (
    <span className={"envelope " + (ready ? "sunrise" : "")} aria-hidden>
      <i />
      <b>共</b>
    </span>
  );
}
export function Heading({
  jp,
  text,
  close,
}: {
  jp: string;
  text: string;
  close: () => void;
}) {
  return (
    <div className="heading">
      <div>
        <small lang="ja">{jp}</small>
        <h2>{text}</h2>
      </div>
      <button type="button" aria-label="Close" onClick={close}>
        <X />
      </button>
    </div>
  );
}
export function Sketch({
  src,
  change,
}: {
  src?: string;
  change: (url: string) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    history = useRef<string[]>([]);
  const [pen, color] = useState("#2d3431");
  function load(url: string) {
    const c = canvas.current!,
      ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, 600, 230);
    if (url) {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0);
      img.src = url;
    }
  }
  useEffect(() => load(src || ""), []);
  function draw(ev: React.PointerEvent<HTMLCanvasElement>, start = false) {
    const c = ev.currentTarget,
      ctx = c.getContext("2d")!,
      r = c.getBoundingClientRect();
    const x = ((ev.clientX - r.left) * 600) / r.width,
      y = ((ev.clientY - r.top) * 230) / r.height;
    if (start) {
      history.current.push(c.toDataURL());
      c.setPointerCapture(ev.pointerId);
      ctx.beginPath();
      ctx.moveTo(x, y);
    }
    if (!c.hasPointerCapture(ev.pointerId)) return;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalCompositeOperation = pen ? "source-over" : "destination-out";
    ctx.strokeStyle = pen || "black";
    ctx.lineWidth = pen ? 4 : 28;
    ctx.lineTo(x + 0.01, y);
    ctx.stroke();
  }
  return (
    <div className="sketch">
      <canvas
        width="600"
        height="230"
        ref={canvas}
        aria-label="Drawing area"
        onPointerDown={(ev) => draw(ev, true)}
        onPointerMove={(ev) => draw(ev)}
        onLostPointerCapture={(ev) => change(ev.currentTarget.toDataURL())}
      />
      <div className="row">
        {["#2d3431", "#c66d73", "#81708a", "#c6b5bf", "#717b8e", ""].map(
          (p, i) => (
            <button
              type="button"
              key={p}
              aria-label={
                ["Ink", "Rose", "Lilac", "Mauve", "Slate", "Erase"][i]
              }
              style={{ background: p, color: "white" }}
              onClick={() => color(p)}
            >
              {!p ? <Eraser color="#2d3431" /> : pen === p ? <Check /> : null}
            </button>
          ),
        )}
        <button
          type="button"
          aria-label="Undo stroke"
          onClick={() => {
            const s = history.current.pop();
            if (s) {
              load(s);
              change(s);
            }
          }}
        >
          <Undo2 />
        </button>
        <button
          type="button"
          onClick={() => {
            load("");
            change("");
            history.current = [];
          }}
        >
          Clear
        </button>
      </div>
    </div>
  );
}
export function Account({
  guest,
  logout,
  name,
  rename,
  close,
  used,
  plus,
  upgrade,
}: {
  guest: boolean;
  logout: () => void;
  name: string;
  rename: (s: string) => void;
  close: () => void;
  used: number;
  plus: boolean;
  upgrade: (b: boolean) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [plans, view] = useState(false);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const total = storageLimitMB(plus);
  return (
    <dialog ref={ref} onCancel={close} className="account">
      <Heading
        text={plans ? "Storage & extras" : "My profile"}
        jp={plans ? "保存容量と特典" : "プロフィール"}
        close={close}
      />
      <div className="pad">
        {plans ? (
          <>
            <p>
              Try a plan in this browser. No payment or cloud storage is
              involved.
            </p>
            {["Free", "Sakura Plus"].map((s, i) => (
              <button
                key={s}
                className={"plan " + (plus === !!i ? "chosen" : "")}
                onClick={() => upgrade(!!i)}
              >
                <Flower2 />
                <span>
                  {s}
                  <em>
                    {i
                      ? storageLimitMB(true) + " MB · Extra seasonal stickers"
                      : storageLimitMB(false) + " MB · Three diary themes"}
                  </em>
                </span>
                {plus === !!i ? <Check /> : "Try"}
              </button>
            ))}
            <button className="primary" onClick={() => view(false)}>
              Back to profile
            </button>
          </>
        ) : (
          <>
            <form
              onSubmit={(ev) => {
                ev.preventDefault();
                rename(
                  String(new FormData(ev.currentTarget).get("name")).trim() ||
                    "Mika",
                );
                close();
              }}
            >
              <div className="identity">
                <Avatar guest={guest} name={name} />
                <label>
                  Display name
                  <input name="name" defaultValue={name} maxLength={24} />
                </label>
              </div>
              <button className="primary">Save profile</button>
            </form>
            <hr />
            <h3>
              <HardDrive size={19} /> Media storage
            </h3>
            <progress value={used} max={total} />
            <p>
              {used.toFixed(2)} MB of {total} MB ·{" "}
              {plus ? "Sakura Plus" : "Free"} preview
            </p>
            <button className="outline" onClick={() => view(true)}>
              Explore plans & stickers
            </button>
            <p>
              <LockKeyhole size={14} />{" "}
              {guest
                ? "Local demo. Anyone using this browser can access demo entries."
                : "Local account. Your diary is saved in this browser only."}
            </p>
            <button className="outline" onClick={logout}>
              {guest ? "Exit demo" : "Log out"}
            </button>
          </>
        )}
      </div>
    </dialog>
  );
}
export function Recording({ kind }: { kind: string }) {
  const [time, set] = useState(0);
  useEffect(() => {
    const id = setInterval(() => set((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="recording">
      <b>●</b> {kind} · 00:{String(time).padStart(2, "0")} / 01:00{" "}
      <span aria-hidden>▂▃▅▆▃▇▅▃▇▃▆▂</span>
    </div>
  );
}
