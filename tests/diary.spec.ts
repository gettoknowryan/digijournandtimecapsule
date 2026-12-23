import { test, expect } from "@playwright/test";
import { blank } from "../app/model";
import { readdirSync } from "node:fs";
test("private account, backup and server-enforced capsule", async ({
  request,
  playwright,
  baseURL,
}) => {
  const email = crypto.randomUUID() + "@example.test",
    password = crypto.randomUUID();
  const call = (action: string, entry?: unknown) =>
    request.post("/api/journal", { data: { action, entry, email, password } });
  expect((await (await call("register")).json()).entries).toEqual([]);
  const secret = "never send before opening";
  const entry = {
    ...blank,
    title: "Sealed",
    body: secret,
    unlock: Date.now() + 2400,
    media: ["/lake.jpg"],
  };
  const saved = await (await call("save", entry)).json();
  const capsule = saved.entries[0];
  expect(capsule.locked).toBeTruthy();
  expect(capsule).not.toHaveProperty("media");
  expect(JSON.stringify(saved)).not.toContain(secret);
  expect(
    (await call("save", { ...entry, id: capsule.id, unlock: 0 })).status(),
  ).toBe(403);
  expect((await call("delete", capsule)).status()).toBe(403);
  const other = await playwright.request.newContext({ baseURL });
  await other.post("/api/journal", { data: { action: "list" } });
  expect(
    (
      await other.post("/api/journal", {
        data: { action: "delete", entry: capsule },
      })
    ).status(),
  ).toBe(404);
  await new Promise((r) => setTimeout(r, 2500));
  expect((await (await call("list")).json()).entries[0].body).toBe(secret);
  expect(
    await (
      await other.post("/api/journal", { data: { action: "list" } })
    ).text(),
  ).not.toContain(secret);
  await other.dispose();
  await call("logout");
  expect(await (await call("list")).text()).not.toContain(secret);
  expect((await (await call("login")).json()).entries[0].body).toBe(secret);
  expect(
    readdirSync(".tomoni/tests").some((s) => s.startsWith("backup-")),
  ).toBe(true);
});
test("create, record, search, calendar, update, delete on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", {
      value: class {
        onresult?: (event: unknown) => void;
        start() {
          this.onresult?.({
            resultIndex: 0,
            results: [{ isFinal: true, 0: { transcript: "Test recording" } }],
          });
        }
        stop() {}
        abort() {}
      },
    });
  });
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("New entry");
  await page.getByLabel("Title", { exact: true }).fill("My test");
  await page.getByLabel("Journal text").fill("sailboat day");
  await page.locator("input[type=file]").setInputFiles("public/lake.jpg");
  await expect(page.locator("dialog img")).toHaveCount(1);
  await page.getByLabel("Transcribe voice and video while recording").check();
  for (const type of ["Voice", "Video"]) {
    await click(type);
    const stop = page.getByRole("button", {
      name: "Stop " + type.toLowerCase(),
    });
    await expect(stop).toBeVisible();
    await page.waitForTimeout(1100);
    await stop.click();
  }
  await expect(page.locator(".attachments video")).toHaveCount(1);
  await expect(page.locator(".attachments audio")).toHaveCount(1);
  await expect(page.getByLabel("Transcript preview")).toHaveValue(
    "Test recording Test recording",
  );
  await page.getByLabel("Transcript preview").fill("Corrected transcript");
  await click("Add to entry");
  await expect(page.getByLabel("Journal text")).toHaveValue(
    "sailboat day\n\nCorrected transcript",
  );
  await click("Save entry");
  await expect(page.getByText("My test", { exact: true })).toBeVisible();
  await page.reload();
  await page.getByPlaceholder("Search entries...").fill("sailboat");
  await expect(page.locator("article")).toHaveCount(1);
  await click("Calendar");
  await page.locator(".calendar button.marked").last().click();
  await click("Read My test");
  await click("Edit entry");
  await page.getByLabel("Title", { exact: true }).fill("Updated");
  await click("Save entry");
  await click("Read Updated");
  await click("Edit entry");
  page.once("dialog", (d) => d.accept());
  await click("Delete");
  await expect(page.locator("dialog")).not.toBeVisible();
  await expect(page.getByText("Updated")).toHaveCount(0);
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(390);
});
test("seal from the editor, reload and inspect countdown", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Time Capsules" }).click();
  await page.getByRole("button", { name: "New capsule" }).click();
  await page.getByLabel("Title", { exact: true }).fill("Later");
  await page.getByLabel("Journal text").fill("Secret letter");
  await page.locator("input[type=datetime-local]").fill("2099-01-02T13:44");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Seal capsule" }).click();
  await expect(page.getByText("Later")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Time Capsules" }).click();
  await page.getByRole("button", { name: "Read Later" }).click();
  await expect(page.locator("dialog")).toContainText("Sealed until");
  await expect(page.locator("dialog")).not.toContainText("Secret letter");
});
test("diary cover opens and the book cycles only through readable entries", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Read Golden hour by the sea" })
    .click();
  const book = page.locator(".volume");
  await expect(book.locator(".book-cover")).toBeAttached();
  await expect(book).toHaveClass(/rest/);
  await expect(book.locator("h2")).toHaveText("Golden hour by the sea");
  await book.locator(".snapshot img").click();
  await expect(book).toHaveClass(/rest/);
  await expect(book.locator("h2")).toHaveText("Little things lately");
  await page.keyboard.press("ArrowLeft");
  await expect(book).toHaveClass(/rest/);
  await expect(book.locator("h2")).toHaveText("Golden hour by the sea");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Previous page" }).click();
  await expect(book).toHaveClass(/rest/);
  await expect(book.locator("h2")).toHaveText("A weekend away");
  await book.locator(".writing p").click();
  await expect(book).toHaveClass(/rest/);
  await expect(book.locator("h2")).toHaveText("Golden hour by the sea");
  await page.getByRole("button", { name: "Edit entry" }).click();
  await expect(page.getByLabel("Title", { exact: true })).toHaveValue(
    "Golden hour by the sea",
  );
});
