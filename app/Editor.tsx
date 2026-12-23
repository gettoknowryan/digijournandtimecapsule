import { useState, useRef, useEffect } from "react";
import {
  Camera,
  Pause,
  Play,
  RotateCcw,
  SwitchCamera,
  Mic,
  Paperclip,
  Square,
  X,
  LockKeyhole,
  Trash2,
} from "lucide-react";
import { Entry, moods, faces, themes } from "./model";

import { Memory, LevelMeter, minutes, isPhoto, isMovie } from "./Memory";
import { fixWebmDuration } from "@fix-webm-duration/fix";
const readFile = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onerror = reject;
    r.onload = () =>
      resolve(
        "data:" +
          file.type.split(";")[0] +
          ";base64," +
          String(r.result).split(",").pop(),
      );
    r.readAsDataURL(file);
  });
export default function Editor({
  guest,
  initial,
  seal,
  busy,
  save,
  remove,
}: {
  guest: boolean;
  initial: Entry;
  seal: boolean;
  busy: boolean;
  save: (e: Entry) => void;
  remove: () => void;
}) {
  const [e, set] = useState(initial);
  const [lock, setLock] = useState(seal);
  const [date, setDate] = useState("");
  const [message, warn] = useState("");
  const [recording, record] = useState("");
  const [reading, setReading] = useState(false);
  const [transcribe, toggleSpeech] = useState(false);
  const [transcript, setTranscript] = useState("");
  const recognition = useRef<SpeechRecognition | null>(null);
  const Speech =
    typeof window !== "undefined" &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);
  function listen() {
    if (!Speech || !transcribe) return;
    try {
      const speech = new Speech();
      recognition.current = speech;
      speech.continuous = true;
      speech.lang = navigator.language;
      speech.onresult = (event) => {
        if (!alive.current || recognition.current !== speech) return;
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            const words = event.results[i][0].transcript;
            setTranscript((previous) => (previous + " " + words).trim());
          }
        }
      };
      speech.onerror = () => {
        if (alive.current)
          warn("Transcription stopped. Your recording will still be attached.");
      };
      speech.start();
    } catch {
      warn("Speech recognition is unavailable. Recording will continue.");
    }
  }
  const [paused, pause] = useState(false);
  const [elapsed, tick] = useState(0);
  const [rear, flip] = useState(false);
  const [devices, cameras] = useState<MediaDeviceInfo[]>([]);
  const [camera, chooseCamera] = useState("");
  const started = useRef(0),
    accumulated = useRef(0);
  const discarded = useRef(false);
  const active = recording === "Voice" || recording === "Video";
  const panel = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      recognition.current?.abort();
      if (recorder.current && recorder.current.state !== "inactive")
        recorder.current.stop();
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  function patch(changes: Partial<Entry>) {
    set((old) => ({ ...old, ...changes }));
  }

  function remaining(replace = -1) {
    return (
      8388608 -
      e.media.reduce(
        (n, src, i) =>
          n +
          (i === replace || src.startsWith("/")
            ? 0
            : Math.ceil(src.length * 0.75)),
        0,
      )
    );
  }
  async function add(files: Blob[], replace = -1) {
    if (!files.length) return;
    if (
      files.length + e.media.length - (replace >= 0 ? 1 : 0) > 8 ||
      files.reduce((n, f) => n + f.size + 80, 0) > remaining(replace)
    )
      return warn("Choose up to 8 files, 8 MB total.");
    setReading(true);
    try {
      const media = [...e.media];
      media.splice(
        replace >= 0 ? replace : media.length,
        replace >= 0 ? 1 : 0,
        ...(await Promise.all(files.map(readFile))),
      );
      patch({ media });
    } catch {
      warn("Could not read this file.");
    } finally {
      setReading(false);
    }
  }
  function elapsedMs() {
    return (
      accumulated.current +
      (started.current ? performance.now() - started.current : 0)
    );
  }
  useEffect(() => {
    if (!active) return;
    panel.current?.scrollIntoView({ block: "nearest" });
    const timer = setInterval(() => tick(elapsedMs()), 200);
    return () => clearInterval(timer);
  }, [active]);
  function hold() {
    const r = recorder.current;
    if (r?.state === "recording") {
      r.pause();
      accumulated.current = elapsedMs();
      started.current = 0;
      recognition.current?.stop();
      pause(true);
    } else if (r?.state === "paused") {
      r.resume();
      started.current = performance.now();
      pause(false);
      listen();
    }
  }
  function finish(cancel = false) {
    const r = recorder.current;
    if (!r || r.state === "inactive") return;
    discarded.current = cancel;
    accumulated.current = elapsedMs();
    started.current = 0;
    if (cancel) recognition.current?.abort();
    else recognition.current?.stop();
    r.stop();
    record("Finishing…");
  }
  async function start(video: boolean, replace = -1) {
    warn("");
    const budget = remaining(replace);
    if (budget < 100000 || (replace < 0 && e.media.length >= 8))
      return warn("Remove an attachment to make space for a recording.");
    document
      .querySelectorAll<HTMLMediaElement>("dialog audio,dialog video")
      .forEach((m) => m.pause());
    record("Requesting permission…");
    const before = transcript;
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: video
          ? {
              width: 640,
              height: 360,
              ...(camera
                ? { deviceId: { exact: camera } }
                : { facingMode: { ideal: rear ? "environment" : "user" } }),
            }
          : false,
      });
      if (!alive.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = new MediaRecorder(stream, {
        videoBitsPerSecond: 700000,
        audioBitsPerSecond: 64000,
      });
      recorder.current = r;
      const chunks: Blob[] = [];
      let size = 0,
        limited = false;
      r.ondataavailable = (event) => {
        if (!event.data.size) return;
        if (size + event.data.size < budget - 4096) {
          chunks.push(event.data);
          size += event.data.size;
        } else limited = true;
        if (size >= budget - 90000 || limited) {
          limited = true;
          if (r.state !== "inactive") finish();
        }
      };
      r.onstop = async () => {
        const ms = elapsedMs();
        r.stream.getTracks().forEach((t) => t.stop());
        if (!alive.current) return;
        if (preview.current) preview.current.srcObject = null;
        try {
          if (discarded.current) {
            recognition.current = null;
            setTranscript(before);
            return;
          }
          if (!size) return warn("No recording captured. Please try again.");
          let clip = new Blob(chunks, { type: r.mimeType.split(";")[0] });
          if (clip.type.endsWith("/webm"))
            clip = await fixWebmDuration(clip, ms, { logger: false }).catch(
              () => clip,
            );
          await add([clip], replace);
          if (limited)
            warn(
              "Recording stopped at the size limit. Review your clip before saving.",
            );
        } finally {
          record("");
          pause(false);
          recorder.current = null;
        }
      };
      accumulated.current = 0;
      started.current = performance.now();
      discarded.current = false;
      tick(0);
      pause(false);
      r.start(400);
      listen();
      record(video ? "Video" : "Voice");
      if (video && preview.current) {
        preview.current.srcObject = stream;
        void preview.current.play().catch(() => {});
        navigator.mediaDevices
          .enumerateDevices()
          .then((all) => {
            if (alive.current)
              cameras(all.filter((d) => d.kind === "videoinput"));
          })
          .catch(() => {});
      }
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      record("");
      chooseCamera("");
      warn(
        "Recording unavailable. Check permissions or choose another camera.",
      );
    }
  }
  const waiting = busy || !!recording || reading;
  return (
    <form
      className={"editor theme" + e.theme}
      onSubmit={(event) => {
        event.preventDefault();
        if (waiting) return;
        const unlock = lock ? new Date(date).getTime() : e.unlock;
        if (lock && !(unlock > Date.now()))
          return warn("Choose a future date and time.");
        if (
          lock &&
          !confirm(
            "Seal this entry? Only its title and dates will be visible until it opens. You cannot edit or delete it early.",
          )
        )
          return;
        save({ ...e, unlock });
      }}
    >
      <h2>{e.id ? "Edit entry" : lock ? "New time capsule" : "New entry"}</h2>
      <input
        aria-label="Title"
        placeholder="Give this memory a title"
        maxLength={120}
        value={e.title}
        onChange={(v) => patch({ title: v.target.value })}
        required
      />
      <textarea
        aria-label="Journal text"
        placeholder="What do you want to remember?"
        rows={5}
        maxLength={30000}
        value={e.body}
        onChange={(v) => patch({ body: v.target.value })}
      />

      <div className="attachments">
        {e.media.map((src, i) => (
          <div key={i}>
            {isPhoto(src) ? (
              <img src={src} alt="Journal attachment" />
            ) : (
              <Memory src={src} />
            )}
            <div className="clip-actions">
              {!isPhoto(src) && (
                <button
                  type="button"
                  disabled={waiting}
                  onClick={() => start(isMovie(src), i)}
                >
                  <RotateCcw />
                  Retake {isMovie(src) ? "video" : "voice"}
                </button>
              )}
              <button
                type="button"
                disabled={waiting}
                aria-label="Remove attachment"
                onClick={() =>
                  patch({ media: e.media.filter((_, j) => j !== i) })
                }
              >
                <X />
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
      <div className={recording ? "studio" : "capture"} ref={panel}>
        <video
          hidden={recording !== "Video"}
          playsInline
          autoPlay
          muted
          ref={preview}
        />
        {active && recorder.current && (
          <>
            <div className="status-line">
              <span className={paused ? "held" : ""} />
              {paused ? "Paused" : recording + " recording"}
              <time>{minutes(elapsed / 1000)}</time>
            </div>
            <LevelMeter stream={recorder.current.stream} paused={paused} />
          </>
        )}
        <div className="tools">
          <input
            hidden
            type="file"
            accept="image/*,audio/*,video/*"
            multiple
            ref={file}
            onChange={(v) => {
              warn("");
              add(Array.from(v.target.files || []));
              v.target.value = "";
            }}
          />
          {recording ? (
            active ? (
              <>
                <button type="button" onClick={hold}>
                  {paused ? <Play /> : <Pause />}
                  {paused ? "Resume" : "Pause"}
                </button>
                <button
                  type="button"
                  className="stop-clip"
                  onClick={() => finish()}
                >
                  <Square />
                  {"Stop " + recording.toLowerCase()}
                </button>
                <button type="button" onClick={() => finish(true)}>
                  Cancel
                </button>
              </>
            ) : (
              <span role="status">{recording}</span>
            )
          ) : (
            <>
              <button
                type="button"
                disabled={waiting}
                onClick={() => file.current?.click()}
              >
                <Paperclip />
                Attach
              </button>
              <button
                type="button"
                disabled={waiting}
                onClick={() => start(false)}
              >
                <Mic />
                Voice
              </button>
              <button
                type="button"
                disabled={waiting}
                onClick={() => start(true)}
              >
                <Camera />
                Video
              </button>
            </>
          )}
        </div>
        {!recording && (
          <div className="camera-choice">
            {devices.length > 1 ? (
              <select
                aria-label="Choose camera"
                value={camera}
                onChange={(v) => chooseCamera(v.target.value)}
              >
                <option value="">Default camera</option>
                {devices.map((d, i) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || "Camera " + (i + 1)}
                  </option>
                ))}
              </select>
            ) : (
              <button
                type="button"
                aria-label="Switch camera"
                onClick={() => flip(!rear)}
              >
                <SwitchCamera />
                {rear ? "Rear preferred" : "Front preferred"}
              </button>
            )}
            <small>
              {Math.max(0, remaining() / 1048576).toFixed(1)} MB left
            </small>
          </div>
        )}
      </div>
      {Speech && (
        <div>
          <label className="flex gap-2 items-center">
            <input
              type="checkbox"
              checked={transcribe}
              disabled={waiting}
              onChange={(v) => toggleSpeech(v.target.checked)}
            />
            Transcribe voice and video while recording
          </label>
          <small>
            Your browser may send audio to its speech service. Review the text
            before adding it.
          </small>
        </div>
      )}
      {transcript && (
        <div>
          <label>
            Transcript preview
            <textarea
              value={transcript}
              onChange={(v) => setTranscript(v.target.value)}
            />
          </label>
          <div className="tools">
            <button
              type="button"
              disabled={waiting}
              onClick={() => {
                const body = [e.body, transcript].filter(Boolean).join("\n\n");
                if (body.length > 30000)
                  return warn(
                    "Shorten your entry before adding the transcript.",
                  );
                patch({ body });
                setTranscript("");
              }}
            >
              Add to entry
            </button>
            <button
              type="button"
              disabled={waiting}
              onClick={() => setTranscript("")}
            >
              Discard
            </button>
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label>
          Category
          <input
            required
            maxLength={40}
            value={e.category}
            onChange={(v) => patch({ category: v.target.value })}
          />
        </label>
        <label>
          Mood
          <select
            value={e.mood}
            onChange={(v) => patch({ mood: v.target.value })}
          >
            {moods.map((m, i) => (
              <option key={m} value={m}>
                {faces[i]} {m}
              </option>
            ))}
          </select>
        </label>
        <label>
          Theme
          <select
            value={e.theme}
            onChange={(v) => patch({ theme: Number(v.target.value) })}
          >
            {themes.map((m, i) => (
              <option key={m} value={i}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label>
          Sticker
          <select
            value={e.sticker}
            onChange={(v) => patch({ sticker: v.target.value })}
          >
            {["", "🌼", "🌻", "💌", "🌙", "🐈", "🌈", "✨", "🍓"].map((s) => (
              <option key={s} value={s}>
                {s || "None"}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={lock}
          onChange={(v) => setLock(v.target.checked)}
        />
        <LockKeyhole />
        Seal as a time capsule
      </label>
      {lock && (
        <>
          <small>
            Your writing, photos, voice notes and videos will stay sealed
            together until this time.
          </small>
          <label>
            Open on (local time)
            <input
              type="datetime-local"
              required
              value={date}
              onChange={(v) => setDate(v.target.value)}
            />
          </label>
        </>
      )}
      {guest && (
        <small>
          Preview only. This session lasts up to 30 days and ends on sign-in.
          Register before writing memories you want to keep.
        </small>
      )}
      {message && <p role="alert">{message}</p>}
      <div className="flex justify-between">
        {e.id && (
          <button
            className="danger"
            type="button"
            disabled={waiting}
            onClick={remove}
          >
            <Trash2 />
            Delete
          </button>
        )}
        <button className="primary ml-auto" disabled={waiting}>
          {lock ? "Seal capsule" : "Save entry"}
        </button>
      </div>
    </form>
  );
}
