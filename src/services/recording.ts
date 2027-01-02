import { recordingLimitMs } from "@/constants/limits";

export function startRecording(
  recorder: MediaRecorder,
  getRecognition: () => SpeechRecognition | null,
  onComplete: (file: Blob) => void,
) {
  const chunks: Blob[] = [];
  recorder.ondataavailable = ({ data }) => chunks.push(data);
  recorder.onstop = () => {
    // Recognition may already have ended when a recording stops.
    try {
      getRecognition()?.stop();
    } catch {}
    recorder.stream.getTracks().forEach((track) => track.stop());
    onComplete(new Blob(chunks, { type: recorder.mimeType }));
  };
  recorder.start();
}

export function scheduleRecordingLimit(recorder: MediaRecorder) {
  return setTimeout(() => {
    if (recorder.state === "recording") recorder.stop();
  }, recordingLimitMs);
}
