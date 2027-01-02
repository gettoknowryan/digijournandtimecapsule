const { chromium } = require("playwright"),
  fs = require("fs"),
  assert = require("assert/strict");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--enable-unsafe-swiftshader",
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  try {
    fs.mkdirSync("screens", { recursive: true });
    const pages = [];
    for (const mobile of [false, true]) {
      const p = await browser.newPage({
        viewport: mobile
          ? { width: 390, height: 844 }
          : { width: 1360, height: 920 },
      });
      p.setDefaultTimeout(3500);
      p.on("pageerror", (error) => {
        console.error(error);
        process.exitCode = 1;
      });
      await p.goto(
        require("url").pathToFileURL(process.cwd() + "/index.html").href,
      );

      const click = (s) => p.getByText(s, { exact: true }).first().click();
      const shot = async (name) => {
        await p.mouse.move(0, 0);
        await p.waitForTimeout(640);
        await p.evaluate(() =>
          Promise.all(
            [...document.images].map((i) => i.decode().catch(() => {})),
          ),
        );
        await p.evaluate(() => document.fonts.ready);
        if (!mobile) pages.push(name);
        const file = "screens/" + name + (mobile ? "-mobile" : "") + ".jpg";
        await p.screenshot({ path: file, quality: 88 });
        assert(
          await p.evaluate(() =>
            [
              document.documentElement,
              ...document.querySelectorAll("dialog[open]"),
            ].every((el) => el.scrollWidth <= el.clientWidth + 1),
          ),
          name,
        );
      };
      const close = () => p.click("dialog[open] [aria-label=Close]");
      await shot("Login");
      await click("Sign up");
      await shot("Sign up");
      await click("Log in");
      await click("Explore demo");
      await p.waitForSelector("article");
      await shot("Diary");
      await click("New entry");
      await p.fill(".title", "A spring afternoon");
      await p.fill(
        ".writingpage textarea",
        "We sat under the cherry trees and watched petals drift down the river.",
      );
      await p.click('[aria-label="🌸"]');
      await p.click('[aria-label="Grateful"]');
      await shot("Diary studio");
      await click("Doodle");
      let box = await p.locator(".sketch canvas").boundingBox();
      await p.mouse.move(box.x + 38, box.y + 40);
      await p.mouse.down();
      await p.mouse.move(box.x + 115, box.y + 58, { steps: 10 });
      await p.mouse.up();
      await p.selectOption("[aria-label=Theme]", "retro");
      await shot("Retro sketchbook");
      await click("Hide sketch");
      await click("Voice");
      await p.waitForSelector(".recording");
      await shot("Voice recording");
      await click("Stop recording");
      await p.waitForSelector("audio");
      await click("Video");
      await p.waitForSelector(".recording");
      await shot("Video recording");
      await click("Stop recording");
      await p.waitForSelector("video[controls]");
      await close();
      await click("An evening in Gion");
      await shot("Entry");
      await close();
      await click("Calendar");
      await shot("Calendar");
      await click("Bookmarks");
      await shot("Bookmarks");
      await click("Time Capsules");
      await shot("Time capsules");
      await click("New capsule");
      await shot("Seal a letter");
      if (mobile)
        await p.locator("input[type=datetime-local]").scrollIntoViewIfNeeded();
      await shot("Unlock date");
      await close();
      await p.locator('[data-state="1"] .card').first().click();
      await shot("Countdown");
      await close();
      await p.locator('[data-state="2"] .card').first().click();
      await shot("Reveal");
      await click("Open letter");
      await p.waitForSelector(".memory", { timeout: 12000 });
      await shot("Photo");
      await click("Read letter");
      await p.waitForTimeout(900);
      await shot("Keepsake");
      if (!mobile) {
        await p.pdf({
          path: process.env.TEMP + "/tomoni-test.pdf",
          printBackground: true,
        });
      }
      await close();
      await p.click("[aria-label=Profile]");
      await shot("Profile");
      await click("Explore plans & stickers");
      await shot("Storage");
      await p.locator(".plan").last().click();
      await click("Back to profile");
      await close();
      await click("My Diary");
      await p.click("[aria-label=Search]");
      await p.fill(".search", "Kyoto");
      await shot("Search");
      await p.close();
    }
    fs.writeFileSync(
      "gallery.html",
      `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width, initial-scale=1"><title>Tomoni · Screen gallery</title><link rel=stylesheet href="src/styles/global.css"><link rel="stylesheet" href="src/styles/components/base.css"><link rel=stylesheet href="src/styles/components/paper.css"><style>main{padding:40px 0}section{display:grid;grid-template-columns:3.5fr 1.1fr;gap:16px;margin:18px 0 55px}img{width:100%;border-radius:8px;border:1px solid #d6ccc2}h1{margin-bottom:32px}a{color:inherit}@media(max-width:650px){section{display:block}section a+a img{max-width:280px}}</style><main><a href="index.html">Open Tomoni ↗</a><h1>共に · Screen gallery</h1>` +
        pages
          .map(
            (n) =>
              "<h2>" +
              n +
              "</h2><section>" +
              ["", "-mobile"]
                .map(
                  (s) =>
                    '<a href="screens/' +
                    n +
                    s +
                    '.jpg"><img src="screens/' +
                    n +
                    s +
                    '.jpg"></a>',
                )
                .join("") +
              "</section>",
          )
          .join("") +
        "</main>",
    );
  } finally {
    await browser.close();
  }
})();
