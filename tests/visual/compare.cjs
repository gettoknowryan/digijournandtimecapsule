const { chromium } = require("playwright");
const { PNG } = require("pngjs");
const { readFileSync, writeFileSync, mkdirSync } = require("node:fs");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const update = process.argv.includes("--update");
const failures = [];
function compare(name, bytes) {
  const file = resolve(__dirname, "baseline", name + ".png");
  if (update) {
    mkdirSync(resolve(__dirname, "baseline"), { recursive: true });
    writeFileSync(file, bytes);
    return;
  }
  const before = PNG.sync.read(readFileSync(file)),
    after = PNG.sync.read(bytes);
  let changed = 0,
    delta = 0;
  if (before.width === after.width && before.height === after.height) {
    for (let i = 0; i < before.data.length; i += 4) {
      const difference = Math.max(
        ...[0, 1, 2].map((c) =>
          Math.abs(before.data[i + c] - after.data[i + c]),
        ),
      );
      if (difference > 32) changed++;
      delta += difference;
    }
    const count = before.width * before.height;
    console.log(
      name,
      ((changed / count) * 100).toFixed(3) + "% changed",
      "mean difference",
      (delta / count).toFixed(3),
    );
    // Allow minor antialiasing and GPU variance between Windows machines.
    if (changed / count <= 0.015 && delta / count <= 2) return;
  }
  failures.push(name);
  mkdirSync("output/visual", { recursive: true });
  writeFileSync("output/visual/" + name + ".png", bytes);
}

(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader", "--force-color-profile=srgb"],
  });
  try {
    for (const width of [1360, 390]) {
      const page = await browser.newPage({
        viewport: { width, height: width === 390 ? 844 : 920 },
        timezoneId: "Asia/Manila",
        locale: "en-US",
      });
      page.on("pageerror", (error) => {
        console.error(error);
        process.exitCode = 1;
      });
      await page.clock.setFixedTime(new Date("2026-12-29T10:30:00Z"));
      await page.goto(pathToFileURL(resolve("index.html")).href);
      const click = (t) => page.getByText(t, { exact: true }).first().click();
      async function shot(n) {
        await page.mouse.move(0, 0);
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].map((i) => i.decode()));
        });
        await page.waitForTimeout(850);
        compare(
          width + "-" + n,
          await page.screenshot({ animations: "disabled", fullPage: true }),
        );
      }
      await shot("login");
      await click("Explore demo");
      await page.waitForSelector("article");
      await shot("diary");
      await click("New entry");
      await shot("editor");
      await page.click("dialog[open] [aria-label=Close]");
      for (const t of ["Calendar", "Bookmarks", "Time Capsules"]) {
        await click(t);
        if (t === "Time Capsules")
          await page.waitForSelector(".vessel.opened canvas:not([hidden])", {
            timeout: 12000,
          });
        await shot(t.toLowerCase().replace(" ", "-"));
      }
      await page.close();
    }
  } finally {
    await browser.close();
  }
  if (failures.length)
    throw Error(
      "Visual differences in " +
        failures.join(", ") +
        ". Inspect output/visual.",
    );
})();
