const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    channel: "chrome",
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1360, height: 930 } });
    p.on("pageerror", (e) => {
      console.error(e);
      process.exitCode = 1;
    });
    p.on("console", (m) => {
      if (m.type() === "error") console.log(m.text().slice(-1400));
    });
    await p.goto(
      require("url").pathToFileURL(process.cwd() + "/index.html").href,
    );
    await p.getByText("Explore demo").click();
    await p.getByText("Time Capsules", { exact: true }).click();
    await p.waitForSelector(".vessel canvas:not([hidden])", { timeout: 6000 });
    await p.evaluate(() => document.fonts.ready);
    await p.waitForSelector(".vessel.opened canvas:not([hidden])");
    await p.screenshot({ path: "screens/Models.jpg", quality: 90 });
    // Keep the fallback source green even when the demo's sealed box is blue.
    await p.getByText("New capsule", { exact: true }).click();
    await p.fill(".title", "Fallback preview");
    await p.getByText("Sakura", { exact: true }).click();
    await p.getByText("Seal capsule", { exact: true }).click();
    await p.waitForSelector('.closed[data-finish="0"] canvas:not([hidden])');
    for (const [pose, file] of [
      ["closed", "closed-case"],
      ["opened", "open-case"],
    ]) {
      const url = await p
        .locator("." + pose + '[data-finish="0"] canvas')
        .first()
        .evaluate((c) => c.toDataURL());
      require("fs").writeFileSync(
        "assets/" + file + ".png",
        Buffer.from(url.split(",")[1], "base64"),
      );
    }
    const model = p.locator(".vessel canvas").first();
    const snap = () => model.evaluate((el) => el.toDataURL());
    const a = await snap();
    await model.hover({ position: { x: 65, y: 60 } });
    await p.waitForTimeout(250);
    assert.notEqual(a === (await snap()), true);
    console.log("3D rotation passed");
  } finally {
    await b.close();
  }
})();
