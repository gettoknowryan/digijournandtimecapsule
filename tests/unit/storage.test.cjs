require("fake-indexeddb/auto");
const { clear, get } = require("idb-keyval");
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { authenticate, demo } = require("@/services/auth");
const { loadJournal, saveJournal } = require("@/services/journal");

beforeEach(async () => {
  await clear();
});
const email = "mika@example.test";
const password = "sample password";
const entries = [
  {
    id: 123,
    title: "春",
    body: "A walk by the river",
    mood: 1,
    photo: "assets/jp1.jpg",
  },
];
async function signup() {
  const user = await authenticate(email, password, "Mika", true);
  assert.equal(typeof user, "object");
  return user;
}
test("demo storage distinguishes first use from an empty journal", async () => {
  assert.equal(await loadJournal(demo), undefined);
  await saveJournal(demo, []);
  assert.deepEqual(await loadJournal(demo), []);
});
test("a new local account has an empty journal independent of the demo", async () => {
  await saveJournal(demo, entries);
  const user = await signup();
  assert.deepEqual(await loadJournal(user), []);
  await saveJournal(user, []);
  assert.deepEqual(await loadJournal(demo), entries);
});
test("signing back in restores the account and its saved entries", async () => {
  const user = await signup();
  await saveJournal(user, entries);
  const stored = await get("journal:" + user.id);
  assert.ok(stored.data instanceof ArrayBuffer);
  assert.ok(stored.iv instanceof Uint8Array);
  const returning = await authenticate(email, password, "", false);
  assert.equal(returning.id, user.id);
  assert.equal(returning.name, "Mika");
  assert.deepEqual(await loadJournal(returning), entries);
});
test("unknown accounts and duplicate signups leave the stored identity alone", async () => {
  assert.equal(
    await authenticate(email, password, "", false),
    "No account found for this email in this browser.",
  );
  const user = await signup();
  assert.equal(
    await authenticate(email, password, "Other", true),
    "This email already has a local account. Log in instead.",
  );
  const returning = await authenticate(email, password, "", false);
  assert.equal(returning.id, user.id);
  assert.equal(returning.name, user.name);
});
test("a wrong password fails without changing journal contents", async () => {
  const user = await signup();
  await saveJournal(user, entries);
  await assert.rejects(authenticate(email, "incorrect", "", false), {
    name: "OperationError",
  });
  assert.deepEqual(await loadJournal(user), entries);
});
