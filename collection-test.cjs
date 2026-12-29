const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1360, height: 920 } });
    p.setDefaultTimeout(5000);
    await p.goto(
      require("url").pathToFileURL(process.cwd() + "/index.html").href,
    );
    const click = (s) => p.getByText(s, { exact: true }).first().click();
    await click("Explore demo");
    await click("Time Capsules");
    const tabs = p.locator(".letterTabs button"),
      cards = p.locator("article.folded");
    for (const [i, n] of [
      [1, 1],
      [2, 1],
      [3, 0],
      [0, 2],
    ]) {
      await tabs.nth(i).click();
      assert.equal(await cards.count(), n);
    }
    for (const [f, name] of [
      ["Momiji", "For tomorrow"],
      ["Yuki", "Winter morning"],
      ["Tsuki", "My private note"],
    ]) {
      await click("New capsule");
      await p.fill(".title", name);
      await click(f);
      if (f !== "Tsuki") await click("Show title before opening");
      await click("Seal capsule");
      await p.waitForSelector("dialog", { state: "hidden" });
      if (f === "Momiji") {
        await p.mouse.move(0, 0);
        await p.waitForTimeout(700);
        await p
          .locator("main")
          .screenshot({ path: "Collection.jpg", quality: 94 });
        await p.setViewportSize({ width: 390, height: 844 });
        await p
          .locator("main")
          .screenshot({ path: "Collection-mobile.jpg", quality: 94 });
        await p.setViewportSize({ width: 1360, height: 920 });
      }
    }
    await p.reload();
    await click("Time Capsules");
    await p.waitForSelector("article.folded");
    assert.equal(await cards.count(), 5);
    assert.equal(await p.getByText("My private note").count(), 0);
    assert.equal(await p.getByText("Winter morning").count(), 1);
    await p.getByLabel("List view").click();
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(550);
    await p
      .locator(".grid.list")
      .screenshot({ path: process.env.TEMP + "/list.jpg" });
    await tabs.nth(2).click();
    await p.locator('[data-state="2"] .card').first().click();
    await click("Open letter");
    await click("Skip animation");
    await p.waitForSelector(".memory");
    await p.keyboard.press("Escape");
    await tabs.nth(3).click();
    assert.equal(await cards.count(), 1);
    console.log(
      "All five finishes, filters, title privacy, saved settings and opening passed",
    );
  } finally {
    await b.close();
  }
})();
