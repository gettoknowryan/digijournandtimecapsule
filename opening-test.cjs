const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 1160, height: 920 } });
    p.on("pageerror", (e) => {
      console.error(e);
      process.exitCode = 1;
    });
    await p.goto(
      require("url").pathToFileURL(process.cwd() + "/index.html").href,
    );
    const click = (s) => p.getByText(s, { exact: true }).first().click();
    await click("Explore demo");
    await click("Time Capsules");
    await p.locator('[data-state="2"] .card').first().click();
    await p.waitForTimeout(400);
    await p.evaluate(() => {
      const raf = window.requestAnimationFrame.bind(window);
      window.mockTime = 0;
      window.requestAnimationFrame = (f) =>
        raf((t) => f(500 + window.mockTime));
    });
    await click("Open letter");
    await p.waitForSelector(".opening");
    for (let t of [
      0, 610, 1130, 2100, 3100, 3700, 4500, 5300, 5960, 6500, 7100, 7660, 8350,
      8700, 9100,
    ]) {
      await p.evaluate((t) => (window.mockTime = t), t);
      await p.waitForTimeout(250);
      await p
        .locator(".opening")
        .screenshot({ path: process.env.TEMP + "/tomoni" + t + ".jpg" });
    }
    await p.evaluate(() => (window.mockTime = 9800));
    await p.waitForSelector(".memory");
    await click("Replay opening");
    await click("Skip animation");
    assert(await p.locator(".memory").isVisible());
    console.log("Opening, replay and skip passed");
  } finally {
    await browser.close();
  }
})();
