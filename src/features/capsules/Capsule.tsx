import { painted, pigment, loaded } from "@/features/capsules/Pigment";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { useEffect, useRef } from "react";
import * as T from "three";

export const finishes = [
  { name: "Sakura", wood: "#a6bc82", end: "#566444", edge: "#d0cf95" },
  { name: "Fuji", wood: "#94b5ca", end: "#455e76", edge: "#cadbe4" },
  { name: "Momiji", wood: "#c58d66", end: "#70412d", edge: "#ebbf91" },
  { name: "Yuki", wood: "#e2d7be", end: "#948771", edge: "#f5ead4" },
  { name: "Tsuki", wood: "#456a5e", end: "#253e38", edge: "#99b0a0" },
];
// A shared renderer caches one still per finish and lid position.
const frames = new Map<number, HTMLCanvasElement>();
const poses = new Map<
  number,
  { scene: T.Scene; cam: T.OrthographicCamera; model: T.Group }
>();
let renderer: T.WebGLRenderer | undefined;
function frame(ready: boolean, turn = 0, finish = 0) {
  const key = finish * 2 + Number(ready);
  if (!turn && frames.has(key)) return frames.get(key)!;
  if (!renderer) {
    const c = document.createElement("canvas");
    const context = c.getContext("webgl2", { alpha: true, antialias: true });
    if (!context) return null;
    renderer = new T.WebGLRenderer({
      canvas: c,
      context,
      alpha: true,
      antialias: true,
    });
    renderer.setSize(800, 450, false);
  }
  const { scene, cam, model } =
    poses.get(key) ?? buildModel(ready, false, finish);
  model.rotation.y = 0.32 + turn;
  if (renderer.domElement.width !== 800) renderer.setSize(800, 450, false);
  renderer.render(scene, cam);
  if (turn) return renderer.domElement;

  const out = document.createElement("canvas");
  out.width = 800;
  out.height = 450;
  out.getContext("2d")!.drawImage(renderer.domElement, 0, 0);
  if (!turn) frames.set(key, out);
  return out;
}
function buildModel(ready: boolean, movie = false, finish = 0) {
  const tone = finishes[finish];
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-3.65, 3.65, 2.053, -2.053, 0.01, 40);
  cam.position.set(0, 0, 12);
  const model = new T.Group();
  scene.add(model);
  const light = new T.DirectionalLight(0xffede4, 2.2);
  light.position.set(-3, 6, 4);
  const rim = new T.DirectionalLight(0xe6eaf9, 1.35);
  rim.position.set(4, 3, -5);
  scene.add(light, rim, new T.HemisphereLight(0xfff9f3, 0xbba6bd, 1.65));
  const material = (color: string, metalness = 0.08, roughness = 0.5) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });

  const brass = material("#d6b58a", 0.38),
    gold = material("#ffebc2", 0.3),
    dark = material("#66523b"),
    pink = material("#ffc9c4"),
    seal = material("#d78186");
  const wood = painted("wood", tone.wood, 0.19, 1);
  const end = painted("wood", tone.end, 0.25, 1);
  const edge = painted("wood", tone.edge, 0.15, 1);
  const lining = painted("wood", "#446055", 0.21, 3);
  const ivory = painted("washi", "#fff8ef", 0.42);
  const blush = painted("washi", "#ffa9af", 0.49);
  function grain(mat: T.MeshStandardMaterial, velvet = false) {
    const ctx = (mat.map!.image as HTMLCanvasElement).getContext("2d")!;
    ctx.globalAlpha = velvet ? 0.23 : 0.83;
    for (let i = 0; i < 300; i++) {
      ctx.beginPath();
      const h = i * 1.9 - 40;
      for (let x = 0; x <= 770; x += 5) {
        const y =
          h +
          Math.sin(x * 0.016 + h * 0.013) * 31 +
          Math.sin(x * 0.029 + h * 0.033) * 5 +
          Math.sin(x * 0.13 + i) * 1.3;
        ctx.lineTo(
          x,
          velvet
            ? y * 1.9 + 135 - x * 0.84 + 12 * Math.sin(i * 5 + x * 0.05)
            : y,
        );
      }
      ctx.lineWidth = velvet ? 16 : 1.9 + 1.3 * Math.sin(i * 7);
      ctx.strokeStyle = velvet
        ? Math.sin(i * 0.19) > 0.32
          ? "#bccfa440"
          : "#233f3214"
        : i % 3 === 0
          ? "#fffde843"
          : "#25411841";
      ctx.stroke();
    }
  }
  grain(wood);
  grain(lining, true);
  function mesh(
    group: T.Group,
    geometry: T.BufferGeometry,
    m: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const part = new T.Mesh(geometry, m);
    part.position.set(x, y, z);
    group.add(part);
    return part;
  }
  function box(
    group: T.Group,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    m: T.Material,
  ) {
    return mesh(
      group,
      new RoundedBoxGeometry(w, h, d, 2, Math.min(0.043, w / 4, h / 4, d / 4)),
      m,
      x,
      y,
      z,
    );
  }
  function stud(
    parent: T.Group,
    x: number,
    y: number,
    z: number,
    r = 0.047,
    m: T.Material = gold,
  ) {
    return mesh(parent, new T.SphereGeometry(r, 12, 8), m, x, y, z);
  }
  function flower(
    parent: T.Group,
    x: number,
    y: number,
    z: number,
    r: number,
    m: T.Material,
  ) {
    for (let j = 0; j < 5; j++) {
      const t = j * Math.PI * 0.4;
      const petal = stud(
        parent,
        x + r * 0.55 * Math.sin(t),
        y + r * 0.55 * Math.cos(t),
        z,
        r,
        m,
      );
      petal.scale.set(0.32, 0.52, 0.105);
      petal.rotation.z = -t;
    }
    stud(parent, x, y, z + 0.018, r * 0.2, gold);
  }

  // Through finger joints alternate between long grain and end grain.
  box(model, 0, -0.71, 0, 5.8, 0.14, 2.4, wood);
  box(model, 0, -0.61, 0, 5.45, 0.07, 2.12, lining);
  const lid = new T.Group();
  model.add(lid);
  lid.position.set(0, 0.79, -1.22);
  lid.rotation.x = ready ? -1.91 : 0;
  box(lid, 0, 0.169, 1.22, 5.82, 0.25, 2.45, wood);
  box(lid, 0, 0.046, 1.22, 5.55, 0.08, 2.17, end);
  box(lid, 0, 0.004, 1.22, 5.42, 0.04, 2.04, lining);
  for (const s of [-1, 1]) {
    box(model, 0, 0, s * 1.14, 5.8, 1.55, 0.16, wood);
    box(model, 2.82 * s, 0, 0, 0.16, 1.55, 2.14, wood);
    box(model, 0, 0.775, s * 1.14, 5.8, 0.026, 0.16, edge);
    box(model, 2.82 * s, 0.775, 0, 0.16, 0.026, 2.14, edge);
    box(model, 2.73 * s, 0, 0, 0.035, 1.46, 2.13, lining);
    box(model, 0, 0, 1.05 * s, 5.44, 1.46, 0.035, lining);
    for (let i = 0; i < 7; i++) {
      const y = (i - 3) * 0.22;
      if (i % 2 === 0) box(model, 2.795 * s, y, 1.22, 0.21, 0.216, 0.014, end);
      else box(model, 2.9 * s, y, 1.129, 0.014, 0.216, 0.18, end);
    }
    box(lid, 0, 0.04, 1.22 + s * 1.15, 5.8, 0.085, 0.14, wood);
    box(lid, s * 2.835, 0.04, 1.22, 0.14, 0.085, 2.19, wood);
    box(lid, 0, -0.014, 1.22 + s * 1.04, 5.51, 0.027, 0.036, edge);
    box(lid, s * 2.738, -0.014, 1.22, 0.036, 0.027, 2.1, edge);
    const x = 2.35 * s;
    box(lid, x, -0.035, 0.137, 0.46, 0.072, 0.214, brass);
    const pin = mesh(
      lid,
      new T.CylinderGeometry(0.059, 0.059, 0.48, 16),
      brass,
      x,
      -0.018,
      0.018,
    );
    pin.rotation.z = Math.PI / 2;
    for (const a of [-0.138, 0.138])
      stud(lid, x + a, -0.076, 0.165, 0.032, dark);
  }
  // Two halves of the clasp separate at the lid seam.
  box(model, 0, 0.652, 1.253, 0.92, 0.265, 0.069, brass);
  box(lid, 0, 0.127, 2.468, 0.79, 0.212, 0.057, brass);
  for (const s of [-1, 1]) {
    stud(model, s * 0.34, 0.667, 1.295, 0.038, dark);
    stud(model, s * 0.34, 0.676, 1.31, 0.024);
    stud(lid, s * 0.29, 0.13, 2.505, 0.029, dark);
  }

  // The turn button passes through the vertical slot before the hasp lifts.
  const hasp = new T.Group(),
    button = new T.Group();
  lid.add(hasp);
  hasp.position.set(0, 0.135, 2.54);
  const axle = mesh(
    hasp,
    new T.CylinderGeometry(0.057, 0.057, 0.47, 24),
    gold,
    0,
    0,
    0,
  );
  axle.rotation.z = Math.PI / 2;
  for (const side of [-1, 1])
    box(hasp, 0.158 * side, -0.28, 0, 0.085, 0.54, 0.065, brass);
  box(hasp, 0, -0.054, 0, 0.35, 0.11, 0.07, brass);
  box(hasp, 0, -0.531, 0, 0.377, 0.063, 0.072, gold);
  model.add(button);
  button.position.set(0, 0.61, 1.39);
  stud(button, 0, 0, -0.075, 0.085, dark);
  box(button, 0, 0, 0, 0.368, 0.125, 0.095, brass);
  box(button, 0, 0.012, 0.048, 0.285, 0.044, 0.015, gold);
  stud(button, 0, 0, 0.064, 0.033, dark);
  hasp.rotation.x = ready ? -0.35 : 0;
  button.rotation.z = ready ? Math.PI / 2 : 0;
  if (ready) {
    gold.emissive.set("#ffca73");
    gold.emissiveIntensity = 0.4;
  }
  const letters: T.Group[] = [];
  for (let n = 0; n < 3; n++) {
    const letter = new T.Group();
    model.add(letter);
    letters.push(letter);
    if (movie && n === 2) continue;
    letter.position.set(
      [0.18, -0.18, 0.18][n],
      ready ? [1.55, 1.34, 1.19][n] : 0,
      [-0.52, 0.01, 0.57][n],
    );
    letter.rotation.z = [-0.035, 0.055, -0.04][n];
    letter.scale.setScalar(ready ? 1.37 : 1);
    letter.rotation.x = ready ? -0.22 : 0;
    box(letter, 0, 0, 0, 2.73, 1.55, 0.11, n < 2 ? blush : ivory);
    for (const s of [-1, 1])
      box(
        letter,
        0.64 * s,
        0.414,
        0.064,
        1.48,
        0.025,
        0.018,
        brass,
      ).rotation.z = 0.48 * s;
    stud(letter, 0, 0.07, 0.09, 0.205, seal).scale.z = 0.3;
    flower(letter, 0, 0.07, 0.16, 0.14, pink);
  }

  for (const [i, group] of letters.slice(0, 2).entries()) {
    box(
      group,
      -0.1,
      0.085,
      -0.131,
      2.82,
      1.51,
      0.049,
      i ? blush : ivory,
    ).rotation.z = 0.025;
    box(group, 0.08, 0.157, -0.203, 2.68, 1.51, 0.046, blush).rotation.z =
      -0.022;
  }
  model.rotation.x = ready ? 0.31 : 0.36;
  model.scale.setScalar(ready ? 0.706 : 1);
  model.position.y = ready ? -0.93 : -0.14;
  if (!movie) pigment(scene);
  const pose = { scene, cam, model, lid, letters, hasp, button };
  if (!movie) poses.set(finish * 2 + Number(ready), pose);
  return pose;
}
export default function Capsule({
  ready,
  date,
  preview = false,
  finish = 0,
  collection = false,
}: {
  ready: boolean;
  date: string;
  preview?: boolean;
  finish?: number;
  collection?: boolean;
}) {
  const showReady = ready;
  ready = ready && !preview;
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = ref.current!,
      parent = el.parentElement!;
    let decoded = false,
      active = true;
    function paint(t: number) {
      const y = 0.32 + t,
        x = ready ? 0.31 : 0.36,
        scale = ready ? 0.706 : 1;
      const dx = 1.23 * Math.sin(y) * scale,
        dy =
          (ready ? -0.93 : -0.14) -
          scale * (0.11 * Math.cos(x) + 1.23 * Math.cos(y) * Math.sin(x));
      const tag = parent.querySelector<HTMLElement>(".nameplate")!;
      tag.style.left = 50 + (dx * 100) / 7.3 + "%";
      tag.style.top = 50 - (dy * 100) / 4.106 + "%";
      tag.style.transform =
        "translate(-50%, -50%) scale(" +
        scale +
        ") matrix(" +
        [Math.cos(y), -Math.sin(x) * Math.sin(y), 0, Math.cos(x), 0, 0].join(
          ",",
        ) +
        ")";
      if (!decoded) return;
      const pic = frame(ready, t, finish);
      if (!pic) return;
      const ctx = el.getContext("2d")!;
      ctx.clearRect(0, 0, 800, 450);
      ctx.drawImage(pic, 0, 0);
      el.hidden = false;
    }
    paint(0);
    let id = 0;
    loaded
      .then(() => {
        if (!active) return;
        decoded = true;
        paint(0);
        if (
          !el.hidden &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          parent.addEventListener("pointermove", move);
          parent.addEventListener("pointerleave", leave);
        }
      })
      .catch(() => {
        el.hidden = true;
      });

    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = parent.getBoundingClientRect();
      cancelAnimationFrame(id);
      id = requestAnimationFrame(() =>
        paint((0.5 - (e.clientX - r.left) / r.width) * 0.29),
      );
    };
    const leave = () => {
      cancelAnimationFrame(id);
      paint(0);
    };

    return () => {
      active = false;
      cancelAnimationFrame(id);
      parent.removeEventListener("pointermove", move);
      parent.removeEventListener("pointerleave", leave);
    };
  }, [ready, finish]);
  return (
    <span
      data-finish={finish}
      className={"vessel " + (ready ? "opened" : "closed")}
    >
      {" "}
      <canvas aria-hidden ref={ref} hidden width="800" height="450" />
      <span className="nameplate">
        {collection ? (
          !showReady && <span aria-label={"Opens " + date}>{date}</span>
        ) : (
          <>
            <strong>
              {showReady ? "Ready to open" : "Sealed time capsule"}
            </strong>
            <span>{showReady ? "Open your letter" : "Opens " + date}</span>
          </>
        )}
      </span>
    </span>
  );
}

// Independent scene so a reveal cannot move the cached card models.
declare const PHOTO_SCENES: string;
function openingScene(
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
  // The pocket, triangular flap, and folded sheet are separate physical layers.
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
  // Let longer titles wrap without narrowing the individual letterforms.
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
    // Pull back from the latch as the lid swings around its rear hinge.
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
    // Leave the wax on the flap. It travels with the paper as the seal breaks.
    flap.position.z = 0.095 - 0.165 * ease(t, 5.87, 6.26);
    flap.rotation.x =
      -0.14 * ease(t, 5.38, 5.55) -
      3.34 * flapOpen +
      0.08 * ease(t, 6.38, 6.57);
    // Lift the folded note out through the pocket before the sleeve drifts away.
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
    // A slight curl follows the crease, relaxing toward the free edge.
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

export function Opening({
  finishIndex = 0,
  photo = "",
  title,
  body,
  finish,
}: {
  title: string;
  body: string;
  finishIndex?: number;
  photo?: string;
  finish: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    done = useRef(false),
    callback = useRef(finish);
  callback.current = finish;
  function complete() {
    if (!done.current) {
      done.current = true;
      callback.current();
    }
  }
  useEffect(() => {
    const canvas = ref.current!,
      host = canvas.parentElement!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) {
      complete();
      return;
    }
    let frameId = 0,
      start = 0,
      stage: ReturnType<typeof openingScene> | undefined;
    const ctx = canvas.getContext("2d")!;
    function run(time: number) {
      if (done.current) return;
      if (!start) start = time;
      const t = (time - start) / 1000;
      if (t > (stage ? 9.65 : 5) || motion.matches) {
        complete();
        return;
      }
      if (stage && renderer) {
        stage.pose(t);
        if (renderer.domElement.width !== 960)
          renderer.setSize(960, 800, false);
        renderer.render(stage.scene, stage.cam);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);
      }
      frameId = requestAnimationFrame(run);
    }
    let cancelled = false;
    const panel = photo.match(/^assets\/(?:jp)?([0-5])\.jpg$/);
    const image = photo ? new Image() : undefined;
    if (image) image.src = panel ? PHOTO_SCENES : photo;
    Promise.allSettled([
      image?.decode(),
      document.fonts.load("500 53px Caveat, Yomogi", body.slice(0, 800)),
      document.fonts.load("600 72px Caveat, Yomogi", title),
    ]).then(() => {
      if (cancelled || done.current) return;
      try {
        if (!renderer) frame(false);
        if (renderer)
          stage = openingScene(
            title,
            body,
            finishIndex,
            image?.naturalWidth ? image : undefined,
            panel ? Number(panel[1]) : undefined,
          );
      } catch {}
      if (!stage) host.classList.add("paperFallback");
      frameId = requestAnimationFrame(run);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frameId);
      stage?.dispose();
      if (renderer) renderer.setSize(800, 450, false);
    };
  }, [title, body, finishIndex, photo]);
  return (
    <div className="opening" role="status" aria-label="Opening your letter">
      <canvas ref={ref} width="960" height="800" aria-hidden />
      <div className="fallbackSheet" aria-hidden>
        {photo ? (
          <img alt="Enclosed photo" src={photo} />
        ) : (
          <>
            <strong>{title}</strong>
            <p>{body}</p>
          </>
        )}
      </div>
      <button type="button" className="outline" onClick={complete}>
        Skip animation
      </button>
    </div>
  );
}
