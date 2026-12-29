import * as T from "three";

// Embed the paint in the bundle so the GPU can use it even from file://.
declare const LACQUER_ATLAS: string;
const atlas = new Image();
atlas.src = LACQUER_ATLAS;
export const loaded = atlas.decode();
const cells = { wood: [0, 0], sakura: [1, 0], washi: [0, 1], fuji: [1, 1] };
type Cell = keyof typeof cells;
export function wash(ctx: CanvasRenderingContext2D, cell: Cell, opacity = 1) {
  const [x, y] = cells[cell],
    w = atlas.naturalWidth / 2,
    h = atlas.naturalHeight / 2;
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.drawImage(
    atlas,
    x * w + 4,
    y * h + 4,
    w - 8,
    h - 8,
    0,
    0,
    ctx.canvas.width,
    ctx.canvas.height,
  );
  ctx.restore();
}
export function painted(cell: Cell, tint: string, opacity: number, age = 0) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 504;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 768, 504);
  wash(ctx, cell, opacity);
  // A thin darker wash at the edges suggests pigment pooling along a joint.
  if (age > 0) {
    ctx.fillStyle = "#413829";
    for (let j = 0; j < 16; j++) {
      ctx.globalAlpha = (age * (1 - j / 16)) / 12;
      ctx.fillRect(j, j, 768 - 2 * j, 1);
      ctx.fillRect(j, 503 - j, 768 - 2 * j, 1);
      ctx.fillRect(j, j, 1, 504 - 2 * j);
      ctx.fillRect(767 - j, j, 1, 504 - 2 * j);
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map,
    roughness: 0.97,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.31,
  });
}

// Anchored to local coordinates, so dry-brush marks stay on moving parts.
export function pigment(scene: T.Scene) {
  const materials = new Set<T.MeshStandardMaterial>();
  scene.traverse((obj) => {
    if (obj instanceof T.Mesh && obj.material instanceof T.MeshStandardMaterial)
      materials.add(obj.material);
  });
  materials.forEach((mat) => {
    mat.metalness *= 0.47;
    mat.roughness = Math.max(mat.roughness, 0.74);
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 pigmentPoint;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\npigmentPoint=position;",
        );
      shader.fragmentShader =
        `
 varying vec3 pigmentPoint;
 float speck(vec2 p) {
 vec3 s=fract(vec3(p.xyx)*.1031);
 s+=dot(s,s.yzx+33.33);
 return fract((s.x+s.y)*s.z);
 }
 float pulp(vec2 p) {
 vec2 a=floor(p),u=smoothstep(0.,1.,fract(p));
 return mix(mix(speck(a),speck(a+vec2(1,0)),u.x),mix(speck(a+vec2(0,1)),speck(a+vec2(1,1)),u.x),u.y);
 }\n` +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
 vec2 mark=pigmentPoint.xy+vec2(.51,1.24)*pigmentPoint.z;
 float fiber=pulp(mark*vec2(42.,113.))-.5;
 float stroke=pulp(mark*vec2(6.,32.))-.5;
 float bloom=pulp(mark*4.)-.5;
 float edge=1.-abs(dot(normal,normalize(vViewPosition)));
 outgoingLight*=1.+.40*fiber+.20*stroke+.14*bloom;
 outgoingLight=mix(outgoingLight,vec3(.035,.047,.039),.62*smoothstep(.53,1.,edge+fiber*.15));
 outgoingLight+=vec3(.045,.038,.027)*smoothstep(.25,.42,fiber);
 #include <opaque_fragment>`,
        );
    };
  });
}
