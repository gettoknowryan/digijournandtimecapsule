import { attachmentLimitMB, MB, recordingLimitMs } from "@/constants/limits";
import {
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
  type RefObject,
} from "react";
import type { Entry } from "@/types/Entry";
export function useCapture(
  entry: Entry | null,
  open: Dispatch<SetStateAction<Entry | null>>,
  dialog: RefObject<HTMLDialogElement | null>,
  warn: (message: string) => void,
) {
  const [record, rec] = useState(""),
    [speech, transcribe] = useState(false),
    [reading, busy] = useState(false);
  const recognition = useRef<SpeechRecognition | null>(null);
  const recorder = useRef<MediaRecorder | null>(null),
    preview = useRef<HTMLVideoElement>(null);
  function attach(file: Blob) {
    if (file.size > attachmentLimitMB * MB)
      return warn("Choose a file under " + attachmentLimitMB + " MB.");
    busy(true);
    warn("");
    const reader = new FileReader(),
      id = entry?.id;
    reader.onloadend = () => busy(false);
    reader.onerror = () => warn("Unable to read file.");
    reader.onload = () =>
      open((old) =>
        old && old.id === id
          ? {
              ...old,
              [file.type.startsWith("image") ? "photo" : "media"]:
                reader.result as string,
            }
          : old,
      );
    reader.readAsDataURL(file);
  }
  async function capture(video: boolean) {
    const owner = preview.current;
    let stream: MediaStream | undefined;
    try {
      rec("Waiting");
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video,
      });
      if (!dialog.current?.open || preview.current !== owner) {
        stream.getTracks().forEach((t) => t.stop());
        rec("");
        return;
      }
      const r = (recorder.current = new MediaRecorder(stream)),
        chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = () => {
        if (recognition.current)
          try {
            recognition.current.stop();
          } catch {}
        r.stream.getTracks().forEach((t) => t.stop());
        rec("");
        attach(new Blob(chunks, { type: r.mimeType }));
      };
      r.start();
      if (speech) {
        try {
          const api =
            window.SpeechRecognition || window.webkitSpeechRecognition;
          const sr = (recognition.current = new api());
          sr.continuous = true;
          sr.lang = navigator.language;
          sr.onresult = (ev: SpeechRecognitionEvent) => {
            const text = Array.from(ev.results, (r) => r[0].transcript).join(
              " ",
            );
            open((old) =>
              old && old.id === entry?.id ? { ...old, transcript: text } : old,
            );
          };
          sr.onerror = () => {
            if (r.state === "recording")
              warn(
                "Speech recognition unavailable. You can type a transcript below.",
              );
          };
          sr.start();
        } catch {
          warn(
            "Live transcription isn't supported here. Add a transcript manually.",
          );
        }
      }

      rec(video ? "Video" : "Audio");
      if (video && preview.current) preview.current.srcObject = stream;
      setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, recordingLimitMs);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      rec("");
      warn("Recording unavailable. Check device permissions or attach a file.");
    }
  }
  function stopCapture() {
    if (recorder.current?.state === "recording") recorder.current.stop();
    recognition.current?.abort();
    recognition.current = null;
  }
  return {
    stopCapture,
    record,
    speech,
    transcribe,
    reading,
    recorder,
    preview,
    attach,
    capture,
  };
}
