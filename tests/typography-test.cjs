const { chromium } = require("playwright");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const p = await browser.newPage();
    await p.goto(
      require("url").pathToFileURL(process.cwd() + "/index.html").href,
    );
    await p.getByText("Explore demo").click();
    await p.waitForSelector("article");
    const result = await p.evaluate(async () => {
      await document.fonts.ready;
      return Object.fromEntries(
        [
          ".logo",
          ".sealmark",
          "nav button",
          "h1",
          "h2",
          "h3",
          ".copy p",
          ".primary",
        ].map((sel) => {
          const style = getComputedStyle(document.querySelector(sel));
          return [
            sel,
            [style.fontFamily.split(",")[0], style.fontWeight, style.fontSize],
          ];
        }),
      );
    });
    console.log(result);
    for (const [font, w, sample] of [
      ["Zen Old Mincho", 600, "共に"],
      ["Zen Maru Gothic", 500, "Calendar"],
      ["Yomogi", 400, "京都 Spring"],
    ]) {
      const loaded = await p.evaluate(
        async ([name, weight, text]) =>
          (
            await document.fonts.load(weight + ' 18px "' + name + '"', text)
          ).every((f) => f.status === "loaded") &&
          Array.from(document.fonts).some(
            (f) => f.family === name && f.status === "loaded",
          ),
        [font, w, sample],
      );
      assert(loaded, font);
    }
  } finally {
    await browser.close();
  }
})();
