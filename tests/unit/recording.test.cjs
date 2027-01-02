const test = require("node:test");
const assert = require("node:assert/strict");
const {
  startRecording,
  scheduleRecordingLimit,
} = require("@/services/recording");
const { recordingLimitMs } = require("@/constants/limits");

function createRecorder(mimeType) {
  const tracks = [{ stopped: false }, { stopped: false }];
  for (const track of tracks)
    track.stop = () => {
      track.stopped = true;
    };
  return {
    stream: { getTracks: () => tracks },
    mimeType,
    state: "inactive",
    stops: 0,
    start() {
      this.state = "recording";
    },
    stop() {
      this.stops++;
      this.state = "inactive";
      this.onstop();
    },
  };
}
for (const mime of ["audio/webm", "video/webm"]) {
  test(mime + " preserves chunk order and releases every track", async () => {
    const recorder = createRecorder(mime);
    let result;
    startRecording(
      recorder,
      () => null,
      (file) => {
        result = file;
      },
    );
    assert.equal(recorder.state, "recording");
    for (const data of ["first", "second"])
      recorder.ondataavailable({ data: new Blob([data]) });
    recorder.stop();
    assert.equal(result.type, mime);
    assert.equal(await result.text(), "firstsecond");
    assert.ok(recorder.stream.getTracks().every((t) => t.stopped));
  });
}
test("a closed speech session does not discard a recording", () => {
  const recorder = createRecorder("audio/webm");
  let attempts = 0,
    completed = 0;
  startRecording(
    recorder,
    () => ({
      stop() {
        attempts++;
        throw new Error("Already stopped");
      },
    }),
    () => completed++,
  );
  recorder.stop();
  assert.equal(attempts, 1);
  assert.equal(completed, 1);
  assert.ok(recorder.stream.getTracks().every((t) => t.stopped));
});
test("the time limit stops active recordings only", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const active = createRecorder("video/webm"),
    manual = createRecorder("audio/webm");
  for (const r of [active, manual]) {
    startRecording(
      r,
      () => null,
      () => {},
    );
    scheduleRecordingLimit(r);
  }
  manual.stop();
  t.mock.timers.tick(recordingLimitMs - 1);
  assert.equal(active.stops, 0);
  t.mock.timers.tick(1);
  assert.equal(active.stops, 1);
  assert.equal(manual.stops, 1);
});
