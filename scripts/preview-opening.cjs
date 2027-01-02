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
    await p.waitForTimeout(540);
    await p.evaluate(() => {
      const raf = window.requestAnimationFrame.bind(window);
      window.mockTime = 0;
      window.requestAnimationFrame = (f) =>
        raf((t) => f(500 + window.mockTime));
    });
    await click("Open letter");
    await p.waitForSelector(".opening");
    const { GIFEncoder, quantize, applyPalette } = require("gifenc");
    const gif = GIFEncoder();
    const canvas = p.locator(".opening canvas");
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(300);
    for (let t = 0; t < 9650; t += 50) {
      const url = await canvas.evaluate(async (el, t) => {
        window.mockTime = t;
        await new Promise((resolve) => requestAnimationFrame(resolve));
        const out = document.createElement("canvas");
        out.width = 648;
        out.height = 540;
        const c = out.getContext("2d");
        const grad = c.createLinearGradient(0, 0, 648, 540);
        grad.addColorStop(0, "#e5e9dc");
        grad.addColorStop(1, "#f5e3dc");
        c.fillStyle = grad;
        c.fillRect(0, 0, 648, 540);
        c.shadowColor = "#3b2e2930";
        c.shadowBlur = 10;
        c.shadowOffsetY = 8;
        c.drawImage(el, 0, 0, 648, 540);
        return out.toDataURL();
      }, t);
      const { data } = require("pngjs").PNG.sync.read(
        Buffer.from(url.split(",")[1], "base64"),
      );
      const palette = quantize(data, 192);
      gif.writeFrame(applyPalette(data, palette), 648, 540, {
        palette,
        delay: t === 9600 ? 3000 : 50,
      });
    }
    gif.finish();
    require("fs").writeFileSync("Opening.gif", gif.bytes());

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
