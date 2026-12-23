import { useEffect, useRef, useState } from "react";
import { Pause, Play, Mic, Film } from "lucide-react";

export const isVoice = (s: string) =>
  s.startsWith("data:audio") || s === "/shore-voice.wav";
export const isMovie = (s: string) =>
  s.startsWith("data:video") || s === "/shore-film.webm";
export const isPhoto = (s: string) => !isVoice(s) && !isMovie(s);
export function minutes(seconds: number) {
  const n = Number.isFinite(seconds) ? Math.floor(seconds) : 0;
  return (
    String(Math.floor(n / 60)).padStart(2, "0") +
    ":" +
    String(n % 60).padStart(2, "0")
  );
}

function solo(target: HTMLMediaElement) {
  target
    .closest("dialog")
    ?.querySelectorAll<HTMLMediaElement>("audio,video")
    .forEach((other) => {
      if (other !== target && !other.muted) other.pause();
    });
}
function Tape({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [position, seek] = useState(0);
  const [length, duration] = useState(0);
  const [broken, fail] = useState(false);
  return (
    <div className={"tape-player " + (playing ? "rolling" : "")}>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onDurationChange={(e) => {
          if (Number.isFinite(e.currentTarget.duration))
            duration(e.currentTarget.duration);
        }}
        onTimeUpdate={(e) => seek(e.currentTarget.currentTime)}
        onPlay={(e) => {
          solo(e.currentTarget);
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onError={() => fail(true)}
      />
      <div className="tape-label">
        <Mic />
        Voice memory
        <div className="spools">
          <i />
          <i />
        </div>
      </div>
      <div className="tape-transport">
        <button
          type="button"
          aria-label={playing ? "Pause voice memory" : "Play voice memory"}
          onClick={() => {
            const player = audio.current!;
            if (player.paused) player.play().catch(() => fail(true));
            else player.pause();
          }}
        >
          {playing ? <Pause /> : <Play />}
        </button>
        <input
          aria-label="Voice position"
          type="range"
          step=".01"
          max={length || 1}
          min={0}
          disabled={!length}
          value={length ? Math.min(length, position) : 0}
          onChange={(e) => {
            audio.current!.currentTime = Number(e.target.value);
            seek(Number(e.target.value));
          }}
        />
        <time>
          {minutes(position)} / {minutes(length)}
        </time>
      </div>
      {broken && <small role="alert">Audio unavailable in this browser.</small>}
    </div>
  );
}
function FilmPrint({ src }: { src: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [started, start] = useState(false);
  const [broken, fail] = useState(false);
  return (
    <div className="film-print">
      <div className="movie-window">
        <video
          playsInline
          controls={started}
          ref={video}
          preload="metadata"
          src={src + "#t=0.01"}
          onPlay={(e) => {
            solo(e.currentTarget);
            start(true);
          }}
          onEnded={() => start(false)}
          onError={() => fail(true)}
        />
        {!started && !broken && (
          <button
            type="button"
            aria-label="Play video memory"
            onClick={() => video.current?.play().catch(() => fail(true))}
          >
            <Play fill="currentColor" />
          </button>
        )}
      </div>
      <div className="film-caption">
        <Film />
        {broken ? "Video unavailable in this browser" : "Video memory"}
      </div>
    </div>
  );
}
export function Memory({ src }: { src: string }) {
  return (
    <div className="memory-player" onClick={(event) => event.stopPropagation()}>
      {isVoice(src) ? <Tape src={src} /> : <FilmPrint src={src} />}
    </div>
  );
}

export function LevelMeter({
  stream,
  paused,
}: {
  stream: MediaStream;
  paused: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (paused || !window.AudioContext) return;
    const ctx = new AudioContext(),
      source = ctx.createMediaStreamSource(stream),
      meter = ctx.createAnalyser();
    source.connect(meter);
    meter.fftSize = 1024;
    const samples = new Uint8Array(meter.fftSize);
    const bars = Array(54).fill(2);
    const draw = canvas.current!.getContext("2d")!;
    const timer = setInterval(() => {
      meter.getByteTimeDomainData(samples);
      let peak = 0;
      for (const sample of samples)
        peak = Math.max(peak, Math.abs(sample - 128));
      bars.shift();
      bars.push(2 + Math.min(62, peak * 1.4));
      draw.clearRect(0, 0, 540, 70);
      bars.forEach((height, i) => {
        draw.fillStyle = i > 44 ? "#ad432b" : "#d77853";
        draw.fillRect(10 * i, 35 - height / 2, 6, height);
      });
    }, 55);
    return () => {
      clearInterval(timer);
      source.disconnect();
      void ctx.close();
    };
  }, [stream, paused]);
  return (
    <canvas
      className="level-meter"
      width="540"
      height="70"
      ref={canvas}
      aria-label="Microphone waveform"
    />
  );
}
