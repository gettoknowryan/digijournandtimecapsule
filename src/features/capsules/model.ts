import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { painted, pigment } from "./Pigment";
import { finishes } from "./finish";

export function buildModel(ready: boolean, movie = false, finish = 0) {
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
  return { scene, cam, model, lid, letters, hasp, button };
}
