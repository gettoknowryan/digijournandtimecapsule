const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(pathToFileURL(resolve("index.html")).href);
    const click = (name) =>
      page.getByText(name, { exact: true }).first().click();
    await click("Explore demo");
    await click("New entry");
    await page.fill(".title", "Recording check");
    for (const [mode, type] of [
      ["Voice", "audio"],
      ["Video", "video"],
    ]) {
      await click(mode);
      await page.getByText("Stop recording", { exact: true }).waitFor();
      // Allow Chrome's synthetic devices to deliver media to the recorder.
      await page.waitForTimeout(750);
      await click("Stop recording");
      const player = page.locator(type + "[controls]");
      await player.waitFor();
      const src = await player.getAttribute("src");
      assert(src.startsWith("data:" + type + "/") && src.length > 100);
      if (mode === "Voice") await click("Remove recording");
    }
    await click("Save entry");
    await page.locator("dialog").waitFor({ state: "hidden" });
    await page.reload();
    await click("Recording check");
    await page.locator("video[controls]").waitFor();
    assert.deepEqual(errors, []);
    console.log("Voice and video recording, removal and persistence passed");
  } finally {
    await browser.close();
  }
})();
