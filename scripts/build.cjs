const fs = require("fs");
// Preserve existing asset URLs in saved journals and the offline build.
fs.cpSync("public/assets", "assets", { recursive: true });
require("esbuild").buildSync({
  entryPoints: ["src/App.tsx"],
  bundle: true,
  minify: true,
  define: {
    PHOTO_SCENES: JSON.stringify(
      "data:image/png;base64," +
        fs.readFileSync("assets/spring-scenes.png", "base64"),
    ),
    LACQUER_ATLAS: JSON.stringify(
      "data:image/png;base64," +
        fs.readFileSync("assets/lacquer.png", "base64"),
    ),
  },
  outfile: "app.js",
  jsx: "automatic",
});
fs.writeFileSync(
  "index.html",
  `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Tomoni · My Diary</title><link rel="stylesheet" href="src/styles/global.css"><link rel="stylesheet" href="src/styles/components/base.css"><link rel="stylesheet" href="src/styles/components/screens.css"><link rel="stylesheet" href="src/styles/components/auth.css"><link rel="stylesheet" href="src/styles/components/paper.css"></head><body><div id="root"></div><script src="app.js"></script></body></html>`,
);

const dir = "assets/fonts";
fs.mkdirSync(dir, { recursive: true });
let fonts = "";
for (const [family, weights] of Object.entries({
  "zen-old-mincho": [500, 600, 700],
  "zen-maru-gothic": [400, 500, 700],
  caveat: [500, 600],
  yomogi: [400],
})) {
  const root = "node_modules/@fontsource/" + family;
  fs.copyFileSync(root + "/LICENSE", dir + "/" + family + "-license.txt");
  for (const weight of weights) {
    const css = fs.readFileSync(root + "/" + weight + ".css", "utf8");
    fonts += css.replace(/url\(\.\/files\/([^)]+)\)/g, (_, name) => {
      fs.copyFileSync(root + "/files/" + name, dir + "/" + name);
      return "url(./" + name + ")";
    });
  }
}
fs.writeFileSync(dir + "/fonts.css", fonts);
