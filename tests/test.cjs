const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage({ viewport: { width: 1360, height: 920 } });
    p.on("pageerror", (error) => {
      console.error(error);
      process.exitCode = 1;
    });
    await p.goto(
      require("url").pathToFileURL(process.cwd() + "/index.html").href,
    );
    await p.getByText("Explore demo").click();
    await p.waitForSelector("article");
    await p.evaluate(() => document.fonts.ready);
    const snap = async (name) => {
      await p.waitForTimeout(250);
      await p.screenshot({ path: process.env.TEMP + "/" + name + ".jpg" });
    };
    await snap("tomoni");
    await p.setViewportSize({ width: 390, height: 844 });
    await snap("tomonim");
    const click = (text) =>
      p.getByText(text, { exact: true }).first().click({ timeout: 3000 });
    for (let lock of [false, true]) {
      await click("New entry");
      await p.fill(".title", lock ? "Secret" : "Tomoni QA");
      if (lock) await click("Seal as a time capsule");
      await click(lock ? "Seal capsule" : "Save entry");
      await p.waitForSelector("dialog", { state: "hidden" });
      await p.reload();
      if (lock) await click("Time Capsules");
      await (
        lock
          ? p.locator('[data-state="1"] .card')
          : p.getByText("Tomoni QA", { exact: true })
      )
        .first()
        .waitFor({ timeout: 3000 });
      if (lock && (await p.getByText("Secret").count())) throw Error("exposed");
    }
    await click("Calendar");
    await click("Bookmarks");
    await click("My Diary");
    await p.click('[aria-label="Search"]');
    await p.fill(".search", "Tomoni QA");
    const assert = require("node:assert/strict");
    assert.equal(await p.locator("article").count(), 1);
    await p.click(".star");
    await click("Bookmarks");
    await click("Tomoni QA");
    await click("Edit entry");
    await p.fill("textarea", "New text");
    await click("Save entry");
    await p.waitForSelector("dialog", { state: "hidden" });
    await p.reload();
    await click("New text");
    p.on("dialog", (d) => d.accept());
    await p.click('[aria-label="Delete"]');
    await p.waitForSelector("dialog", { state: "hidden" });
    await click("Calendar");
    await p.click(".marked");
    await p.click('[aria-label="List view"]');
    for (let width of [320, 390, 768, 820, 1024, 1360]) {
      await p.setViewportSize({ width, height: 800 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
        "overflow " + width,
      );
    }
    console.log("Passed");
  } finally {
    await browser.close();
  }
})();
