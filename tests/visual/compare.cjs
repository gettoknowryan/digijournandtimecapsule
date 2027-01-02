const { chromium } = require("playwright");
const { PNG } = require("pngjs");
const { readFileSync, writeFileSync, mkdirSync } = require("node:fs");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

const update = process.argv.includes("--update");
const failures = [];
// Chrome resamples downscaled paintings differently on GPU and software runners.
// Average signed channel differences in 2x2 blocks so fine texture cancels,
// while retaining the separate, full-resolution changed-pixel limit.
function blockDifference(before, after) {
  const { width, height } = before;
  let total = 0;
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      let red = 0,
        green = 0,
        blue = 0;
      for (let row = y; row < Math.min(y + 2, height); row++) {
        for (let col = x; col < Math.min(x + 2, width); col++) {
          const i = 4 * (row * width + col);
          red += before.data[i] - after.data[i];
          green += before.data[i + 1] - after.data[i + 1];
          blue += before.data[i + 2] - after.data[i + 2];
        }
      }
      total += Math.max(Math.abs(red), Math.abs(green), Math.abs(blue));
    }
  }
  return total / (width * height);
}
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
    if (changed / count <= 0.015) {
      if (delta / count <= 2) return;
      const mean = blockDifference(before, after);
      console.log(name, "2x2 mean difference", mean.toFixed(3));
      if (mean <= 2) return;
    }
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
