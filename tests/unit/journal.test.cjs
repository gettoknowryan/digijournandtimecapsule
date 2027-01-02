const test = require("node:test");
const assert = require("node:assert/strict");
const {
  storageLimitMB,
  defaultUnlock,
  dayMs,
  minuteMs,
  MB,
} = require("@/constants/limits");
const {
  size,
  statusOf,
  pending,
  locked,
  whenReady,
  fmt,
} = require("@/utils/journal");
const { filterEntries } = require("@/utils/filterEntries");

const month = new Date(2026, 3, 1);
const diary = {
  id: +month,
  title: "Spring",
  body: "River",
  mood: 0,
  photo: "assets/jp0.jpg",
  transcript: "Red bridge",
  star: true,
};
const capsule = {
  ...diary,
  id: +month + 1,
  star: false,
  unlock: Date.UTC(2100, 0, 1),
};
const opened = { ...capsule, id: +month + 2, unlock: 1, revealed: true };
const entries = [diary, capsule, opened];
const select = (options = {}) =>
  filterEntries(entries, {
    page: 0,
    month,
    date: "",
    query: "",
    filter: -1,
    status: 0,
    ...options,
  });
test("default unlock is tomorrow rounded down to the minute", () => {
  const now = +month + 12345;
  assert.equal(defaultUnlock(now), +month + dayMs);
  assert.equal(defaultUnlock(now) % minuteMs, 0);
});
test("media quotas count embedded attachments only", () => {
  assert.equal(storageLimitMB(false), 100);
  assert.equal(storageLimitMB(true), 500);
  assert.equal(size(diary), 0);
  const data = "data:audio/webm;base64,YWJj";
  assert.equal(
    size({ ...diary, media: data, sketch: data }),
    (data.length * 1.5) / MB,
  );
});
test("a capsule becomes ready at its exact unlock time and stays pending until revealed", (t) => {
  t.mock.method(Date, "now", () => capsule.unlock - 1);
  assert.equal(locked(capsule), true);
  assert.equal(statusOf(capsule), 1);
  Date.now.mock.mockImplementation(() => capsule.unlock);
  assert.equal(locked(capsule), false);
  assert.equal(statusOf(capsule), 2);
  assert.equal(pending(capsule), true);
  assert.equal(pending(opened), false);
  assert.equal(statusOf(opened), 3);
});
test("countdown labels follow local calendar days", () => {
  const now = new Date();
  const due = (n) =>
    +new Date(now.getFullYear(), now.getMonth(), now.getDate() + n, 12);
  assert.equal(whenReady(due(0)), "Opens today");
  assert.equal(whenReady(due(1)), "Opens tomorrow");
  assert.equal(whenReady(due(4)), "Opens in 4 days");
});
test("diary and bookmark results respect search, transcripts and mood", () => {
  assert.deepEqual(select({ query: "BRIDGE" }).visible, [diary]);
  assert.deepEqual(select({ page: 3 }).visible, [diary]);
  assert.deepEqual(select({ filter: 1 }).visible, []);
});
test("sealed content is excluded from search and mood filters", () => {
  assert.deepEqual(select({ page: 2, query: "spring" }).visible, [opened]);
  assert.deepEqual(select({ page: 2, filter: 0 }).visible, [opened]);
  const result = select({ page: 2, status: 1 });
  assert.deepEqual(result.matching, [capsule, opened]);
  assert.deepEqual(result.visible, [capsule]);
});
test("calendar limits results to the chosen month and day", () => {
  assert.deepEqual(select({ page: 1, date: fmt(+month) }).visible, entries);
  assert.deepEqual(
    select({ page: 1, month: new Date(2026, 4, 1) }).visible,
    [],
  );
  assert.deepEqual(select({ page: 1, date: fmt(+month + dayMs) }).visible, []);
});
