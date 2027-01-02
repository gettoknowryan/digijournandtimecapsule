import * as T from "three";
import { buildModel } from "./model";

// A shared renderer caches one still per finish and lid position.
const frames = new Map<number, HTMLCanvasElement>();
const poses = new Map<
  number,
  { scene: T.Scene; cam: T.OrthographicCamera; model: T.Group }
>();
let renderer: T.WebGLRenderer | undefined;
export function frame(ready: boolean, turn = 0, finish = 0) {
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

  let pose = poses.get(key);
  if (!pose) {
    pose = buildModel(ready, false, finish);
    poses.set(key, pose);
  }
  const { scene, cam, model } = pose;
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

export function prepareOpening() {
  if (!renderer) frame(false);
  return !!renderer;
}
export function renderOpening(
  scene: T.Scene,
  camera: T.Camera,
  ctx: CanvasRenderingContext2D,
) {
  if (!renderer) return;
  const { canvas } = ctx;
  if (renderer.domElement.width !== 960) renderer.setSize(960, 800, false);
  renderer.render(scene, camera);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(renderer.domElement, 0, 0, canvas.width, canvas.height);
}
export function restoreCardSize() {
  renderer?.setSize(800, 450, false);
}
