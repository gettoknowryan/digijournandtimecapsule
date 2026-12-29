const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ channel: "chrome" });
  try {
    const p = await b.newPage();
    p.setDefaultTimeout(4000);
    p.on("pageerror", (e) => {
      console.error(e);
      process.exitCode = 1;
    });
    await p.goto(
      require("url").pathToFileURL(process.cwd() + "/index.html").href,
    );
    const click = (s) => p.getByText(s, { exact: true }).first().click();
    for (const width of [1360, 390, 320, 820]) {
      await p.setViewportSize({ width, height: width === 1360 ? 920 : 844 });
      for (const name of ["Login", "Sign up"]) {
        if (name === "Sign up") await click(name);
        await p.evaluate(() => document.fonts.ready);
        await p.waitForTimeout(200);
        if (width === 1360 || width === 390)
          await p.screenshot({
            path: "screens/" + name + (width === 390 ? "-mobile" : "") + ".jpg",
            quality: 90,
          });
        assert(
          await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
      }
      await click("Log in");
    }
    await click("Sign up");
    await p.fill("#name", "Hana");
    await p.fill("#email", "hana@example.com");
    await p.fill("#password", "demo-password");
    await p.fill("#confirm", "bad-pass");
    await p.click("form .primary");
    await p.waitForSelector("[role=alert]");
    await p.fill("#confirm", "demo-password");
    await p.click("form .primary");
    await click("New entry");
    await p.fill(".title", "My first letter");
    await click("Save entry");
    await p.waitForSelector("article");
    await p.click("[aria-label=Profile]");
    await click("Log out");
    await p.fill("#email", "hana@example.com");
    await p.fill("#password", "wrong-password");
    await click("Log in");
    await p.waitForSelector("[role=alert]");
    await p.fill("#password", "demo-password");
    await click("Log in");
    await click("My first letter");
    console.log("Account checks passed");
  } finally {
    await b.close();
  }
})();
