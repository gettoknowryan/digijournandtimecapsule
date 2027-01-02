import * as T from "three";
import { painted, pigment } from "./Pigment";
import { buildModel } from "./model";

// The reveal needs its own scene so it cannot move the cached card models.
export function openingScene(
  title: string,
  body: string,
  finish: number,
  photo?: HTMLImageElement,
  panel?: number,
) {
  const { scene, cam, model, lid, letters, hasp, button } = buildModel(
    false,
    true,
    finish,
  );
  cam.top = 3.04;
  cam.bottom = -3.04;
  cam.updateProjectionMatrix();
  const front = letters[2];
  front.clear();
  function stock(color: string) {
    return new T.MeshStandardMaterial({
      color,
      side: T.DoubleSide,
      roughness: 0.95,
      emissive: "#715747",
      emissiveIntensity: 0.42,
    });
  }
  function surface(
    parent: T.Group,
    geo: T.BufferGeometry,
    material: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new T.Mesh(geo, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function triangle(points: number[], color: string) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(points, 3));
    g.computeVertexNormals();
    const uv = [];
    for (let i = 0; i < points.length; i += 3)
      uv.push(
        0.5 + points[i] / 2.73,
        0.5 + (points[i + 1] + (points[1] === 0 ? 0.775 : 0)) / 1.55,
      );
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    const mat = painted("washi", color, points[1] === 0 ? 0.95 : 0.77);
    mat.side = T.DoubleSide;
    return surface(front, g, mat, 0, 0, 0.08);
  }
  surface(
    front,
    new T.PlaneGeometry(2.73, 1.55),
    stock("#ecc7a3"),
    0,
    0,
    -0.07,
  );
  triangle([-1.365, -0.775, 0, 0, -0.09, 0, -1.365, 0.775, 0], "#f4dfc7");
  triangle([1.365, -0.775, 0, 1.365, 0.775, 0, 0, -0.09, 0], "#f6e3ce");
  triangle(
    [-1.365, -0.775, 0, 1.365, -0.775, 0, 0, 0.19, 0],
    "#fff2de",
  ).position.z = 0.084;
  const flap = triangle([-1.365, 0, 0, 0, -0.94, 0, 1.365, 0, 0], "#ffedd6");
  flap.position.set(0, 0.775, 0.095);
  for (const s of [-1, 1]) {
    const seam = new T.Mesh(
      new T.BoxGeometry(1.635, 0.013, 0.005),
      stock("#c79378"),
    );
    seam.rotation.z = 0.6 * s;
    seam.position.set(0.68 * s, -0.465, 0.003);
    flap.add(seam);
  }
  const seal = new T.Group();
  flap.add(seal);
  seal.position.set(0, -0.83, 0.036);
  const red = stock("#cf737b"),
    gold = stock("#ffd4b8");
  surface(
    seal,
    new T.CylinderGeometry(0.206, 0.206, 0.052, 48),
    red,
    0,
    0,
    0,
  ).rotation.x = Math.PI / 2;
  surface(
    seal,
    new T.TorusGeometry(0.167, 0.012, 8, 32),
    stock("#f59b9c"),
    0,
    0,
    0.032,
  );
  for (let i = 0; i < 5; i++) {
    const angle = (i * 2 * Math.PI) / 5;
    const petal = surface(
      seal,
      new T.SphereGeometry(0.052, 12, 8),
      gold,
      0.071 * Math.sin(angle),
      0.071 * Math.cos(angle),
      0.034,
    );
    petal.scale.set(0.63, 1, 0.2);
    petal.rotation.z = -angle;
  }
  function texture(width: number, height: number) {
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    const ctx = c.getContext("2d")!;
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    return { ctx, map };
  }
  const plaque = texture(864, 222);
  plaque.ctx.fillStyle = finish === 4 ? "#fff7df" : "#192b20";
  plaque.ctx.textAlign = "center";
  plaque.ctx.font = '600 82px "Zen Old Mincho"';
  plaque.ctx.fillText("Ready to open", 432, 101);
  plaque.ctx.font = '500 58px "Zen Maru Gothic"';
  plaque.ctx.fillText("Open your letter", 432, 183);
  surface(
    model,
    new T.PlaneGeometry(4.3, 1.11),
    new T.MeshBasicMaterial({ map: plaque.map, transparent: true }),
    0,
    -0.11,
    1.23,
  );
  const { ctx, map } = texture(800, 1046);
  // Keep the grain fixed to the paper as it moves.
  const stockTone = ctx.createLinearGradient(0, 0, 800, 1046);
  stockTone.addColorStop(0, "#fffdf7");
  stockTone.addColorStop(1, "#faf7ed");
  ctx.fillStyle = stockTone;
  ctx.fillRect(0, 0, 800, 1046);
  let seed = 711;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  ctx.fillStyle = "rgba(100,80,50,.045)";
  for (let i = 0; i < 50000; i++)
    ctx.fillRect(random() * 800, random() * 1046, 1 + random() * 3, 1);
  const paperBack = new T.CanvasTexture(document.createElement("canvas"));
  paperBack.image.width = 800;
  paperBack.image.height = 1046;
  paperBack.image.getContext("2d")!.drawImage(ctx.canvas, 0, 0);
  paperBack.colorSpace = T.SRGBColorSpace;

  const margin = 62;
  const textWidth = ctx.canvas.width - 2 * margin;
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#1e3651";
  function wrap(text: string, limit: number) {
    const lines: string[] = [];
    for (const paragraph of text.split(/\r?\n/)) {
      let line = "";
      for (let word of paragraph.split(/(\s+|[\u3000-\u9fff])/u)) {
        if (
          line &&
          ctx.measureText((line + word).trimEnd()).width > textWidth
        ) {
          lines.push(line.trimEnd());
          if (lines.length === limit) return lines;
          line = "";
        }
        if (!line) word = word.trimStart();
        for (const char of word) {
          if (line && ctx.measureText(line + char).width > textWidth) {
            lines.push(line.trimEnd());
            if (lines.length === limit) return lines;
            line = "";
          }
          line += char;
        }
      }
      lines.push(line.trimEnd());
      if (lines.length === limit) break;
    }
    return lines;
  }
  ctx.font = "600 72px Caveat, Yomogi";
  if (ctx.measureText(title).width > textWidth)
    ctx.font = "600 56px Caveat, Yomogi";
  const heading = wrap(title, 2);
  heading.forEach((line, i) => ctx.fillText(line, margin, 137 + i * 68));
  const first = title.trim() ? (heading.length === 1 ? 239 : 315) : 172;
  const rows = Math.floor((980 - first) / 78) + 1;
  const baseline = (row: number) => first + row * 78;
  ctx.fillStyle = "#a2b5c4";
  for (let i = 0; i < rows; i++)
    ctx.fillRect(margin, baseline(i), textWidth, 3);
  ctx.font = "500 53px Caveat, Yomogi";
  ctx.fillStyle = "#1b3657";
  ctx.lineWidth = 0.95;
  ctx.lineJoin = "round";
  wrap(body, rows).forEach((line, i) => {
    ctx.fillText(line, margin, baseline(i));
  });
  // Only the front of the unfolded sheet is visible before the reader turns it.
  if (photo) {
    ctx.fillStyle = "#fffefb";
    ctx.fillRect(0, 0, 800, 1046);
    const atlas = panel !== undefined;
    const w = photo.naturalWidth / (atlas ? 2 : 1),
      h = photo.naturalHeight / (atlas ? 3 : 1);
    const scale = Math.min(710 / w, 810 / h);
    const x = panel === undefined ? 0 : (panel % 2) * w;
    const y = panel === undefined ? 0 : Math.floor(panel / 2) * h;
    ctx.drawImage(
      photo,
      x,
      y,
      w,
      h,
      400 - (w * scale) / 2,
      480 - (h * scale) / 2,
      w * scale,
      h * scale,
    );
    ctx.fillStyle = "#1e3651";
    ctx.font = "500 54px Caveat, Yomogi";
    ctx.textAlign = "center";
    ctx.fillText(title, 400, 556 + (h * scale) / 2, 700);
  }
  const sheet = new T.Group(),
    fold = new T.Group();
  front.add(sheet);
  sheet.add(fold);
  let lower!: T.PlaneGeometry;
  const reverse = new T.MeshBasicMaterial({ map: paperBack });
  reverse.side = T.BackSide;
  const writing = new T.MeshBasicMaterial({ map });
  for (let i = 0; i < 2; i++) {
    const g = new T.PlaneGeometry(2.02, 1.32, 8, 28);
    if (i) lower = g;
    const uv = g.attributes.uv;
    for (let j = 0; j < uv.count; j++) uv.setY(j, (uv.getY(j) + 1 - i) / 2);
    const part = surface(i ? fold : sheet, g, writing, 0, i ? -0.66 : 0.66, 0);
    surface(i ? fold : sheet, g, reverse, 0, part.position.y, -0.004);
  }
  fold.position.z = 0.009;
  const crease = surface(
    sheet,
    new T.PlaneGeometry(2.02, 0.009),
    stock("#dac9b4"),
    0,
    0,
    0.005,
  );
  const ease = (t: number, start: number, end: number) => {
    const u = Math.max(0, Math.min(1, (t - start) / (end - start)));
    return u * u * (3 - 2 * u);
  };
  pigment(scene);

  const rest = lower.attributes.position.clone();
  function pose(t: number) {
    const turn = ease(t, 0.16, 0.62),
      release = ease(t, 0.64, 1.14);
    button.rotation.z = (turn * Math.PI) / 2 + 0.07 * Math.sin(Math.PI * turn);
    hasp.rotation.x =
      -1.52 * release + 0.19 * ease(t, 1.14, 1.32) + 0.51 * ease(t, 1.5, 3.12);
    const pan = ease(t, 1.26, 3.12),
      focus = ease(t, 3.94, 5.34);
    const closeUp = 1 - ease(t, 0.73, 2.1);
    cam.zoom = 1 + 0.65 * closeUp;
    cam.position.set(0.29 * closeUp, 0.23 * closeUp, 12);
    cam.updateProjectionMatrix();
    model.rotation.set(
      (0.36 - 0.05 * pan) * (1 - focus),
      (0.32 - 0.12 * closeUp) * (1 - focus),
      0,
    );
    model.position.y = -0.14 - 1.01 * pan - 5.96 * focus;
    lid.rotation.x = -1.94 * pan + 0.03 * ease(t, 3.12, 3.39);
    // Let the stack rise only once the lid has cleared its upper edge.
    const fan = ease(t, 2.35, 3.55),
      lift = ease(t, 3.55, 4.82);
    for (const [i, letter] of letters.entries()) {
      letter.rotation.x = -0.22 * fan * (1 - focus);
      letter.scale.set(1.37, 0.76 + 0.61 * fan, 1);
      if (i < 2)
        letter.position.y =
          -0.07 + (i ? 1.41 : 1.62) * ease(t, 2.35 + i * 0.11, 3.38 + i * 0.1);
    }
    const flapOpen = ease(t, 5.51, 6.38),
      draw = ease(t, 6.5, 7.66);
    const unfold = ease(t, 7.85, 8.99);
    const scale = 1.37 + 0.41 * focus + 0.19 * unfold;
    front.scale.set(
      scale,
      0.76 + 0.61 * fan + 0.41 * focus + 0.19 * unfold,
      scale,
    );
    const drift = ease(t, 7.25, 8.14);
    const drop = 1.93 * draw + 4.58 * drift;
    front.position.set(
      0.18 * (1 - lift) + 0.41 * drift,
      0.01 + 1.18 * fan + 1.24 * lift + 4.68 * focus - 0.5 * flapOpen - drop,
      0.57 + 0.38 * lift + 0.82 * focus,
    );
    front.rotation.z = -0.04 + 0.115 * lift - 0.075 * focus - 0.19 * drift;
    flap.position.z = 0.095 - 0.165 * ease(t, 5.87, 6.26);
    flap.rotation.x =
      -0.14 * ease(t, 5.38, 5.55) -
      3.34 * flapOpen +
      0.08 * ease(t, 6.38, 6.57);
    const rise =
      (-0.66 * scale +
        1.175 * draw +
        0.1252 * unfold +
        drop +
        0.5 * flapOpen * draw) /
      scale;
    const offset = (-0.41 * drift) / scale;
    const a = 0.19 * drift;
    sheet.position.set(
      Math.cos(a) * offset - Math.sin(a) * rise,
      Math.sin(a) * offset + Math.cos(a) * rise,
      0.29 * ease(t, 7.31, 7.78),
    );
    sheet.rotation.z = a + 0.035 * Math.sin(Math.PI * draw);
    sheet.rotation.x = 0.1 * Math.sin(Math.PI * unfold);
    crease.material.transparent = true;
    crease.material.opacity = 1 - ease(unfold, 0.54, 0.98);
    fold.rotation.x = -Math.PI + 0.016 + (Math.PI - 0.016) * unfold;
    const bend = Math.sin(Math.PI * unfold);
    reverse.color.setScalar(1 - 0.26 * bend);
    const pos = lower.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const v = (0.66 - rest.getY(i)) / 1.32;
      pos.setZ(i, bend * v * v * (0.21 + 0.05 * rest.getX(i)));
    }
    pos.needsUpdate = true;
    lower.computeVertexNormals();
  }
  function dispose() {
    const materials = new Set<T.Material>();
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh) {
        obj.geometry.dispose();
        materials.add(obj.material);
      }
    });
    materials.forEach((m) => {
      if ("map" in m && m.map instanceof T.Texture) m.map.dispose();
      m.dispose();
    });
  }
  return { scene, cam, pose, dispose };
}
