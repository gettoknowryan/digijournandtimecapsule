import { useState, useRef, useEffect } from "react";
import {
  Camera,
  Mic,
  Paperclip,
  Square,
  X,
  LockKeyhole,
  Trash2,
} from "lucide-react";
import { Entry, moods, faces, themes } from "./model";

export function Attachment({ src }: { src: string }) {
  if (src.startsWith("data:audio")) return <audio controls src={src} />;
  if (src.startsWith("data:video"))
    return <video controls playsInline src={src} />;
  return <img src={src} alt="Journal attachment" />;
}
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
  const preview = useRef<HTMLVideoElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      recognition.current?.abort();
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  function patch(changes: Partial<Entry>) {
    set((old) => ({ ...old, ...changes }));
  }
  async function add(files: Blob[]) {
    warn("");
    if (
      files.length + e.media.length > 8 ||
      files.reduce((s, f) => s + f.size, 0) + e.media.join("").length * 0.75 >
        8388608
    )
      return warn("Choose up to 8 files, 8 MB total.");
    setReading(true);
    try {
      patch({
        media: [...e.media, ...(await Promise.all(files.map(readFile)))],
      });
    } catch {
      warn("Could not read this file.");
    } finally {
      setReading(false);
    }
  }
  async function start(video: boolean) {
    warn("");
    record("Requesting permission…");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: video ? { width: 640, height: 360 } : false,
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
      let size = 0;
      r.ondataavailable = (event) => {
        chunks.push(event.data);
        size += event.data.size;
        if (size > 7800000 && r.state === "recording") r.stop();
      };
      r.onstop = () => {
        recognition.current?.stop();
        r.stream.getTracks().forEach((t) => t.stop());
        if (!alive.current) return;
        record("");
        if (size) add([new Blob(chunks, { type: r.mimeType })]);
        else warn("Recording empty. Please try again.");
      };
      r.start(500);
      listen();
      record(video ? "Video" : "Voice");
      if (video && preview.current) preview.current.srcObject = stream;
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      record("");
      warn(
        "Recording unavailable. Check microphone or camera permissions, or attach a file.",
      );
    }
  }
  const waiting = busy || !!recording || reading;
  return (
    <form
      className={"editor theme" + e.theme}
      onSubmit={(event) => {
        event.preventDefault();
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
            <Attachment src={src} />
            <button
              type="button"
              aria-label="Remove attachment"
              disabled={waiting}
              onClick={() =>
                patch({ media: e.media.filter((_, j) => j !== i) })
              }
            >
              <X />
            </button>
          </div>
        ))}
      </div>
      <video
        hidden={recording !== "Video"}
        playsInline
        autoPlay
        muted
        ref={preview}
      />
      <div className="tools">
        <input
          hidden
          type="file"
          accept="image/*,audio/*,video/*"
          multiple
          ref={file}
          onChange={(v) => {
            add(Array.from(v.target.files || []));
            v.target.value = "";
          }}
        />
        {recording ? (
          <button
            type="button"
            disabled={recording.startsWith("Request")}
            onClick={() => recorder.current?.stop()}
          >
            <Square />
            {recording.startsWith("Request")
              ? recording
              : "Stop " + recording.toLowerCase()}
          </button>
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
        <small>8 MB total</small>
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
        <label>
          Open on (local time)
          <input
            type="datetime-local"
            required
            value={date}
            onChange={(v) => setDate(v.target.value)}
          />
        </label>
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
