import * as THREE from "three";
import { BOARD, TALL } from "../core/board.ts";
import { plan } from "./plan.ts";
import { SITES, U, WIDE } from "./site.ts";

/** Half of the map from north to south, in map units */
export const HALF = 90 * TALL * U;
const lin = (c: string) => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };

/** A 256 px tile that repeats without a seam. R = broad patches, G = fine grain, B and A = slope of G, used as small waves */
let kept: THREE.DataTexture | null = null;
export function noise() {
  if (kept) return kept;
  const N = 256, hash = (x: number, y: number, s: number) => { let h = (x * 374761393 + y * 668265263 + s * 974711) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const layer = (x: number, y: number, n: number, s: number) => { const u = (x / N) * n, v = (y / N) * n, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, p = a * a * (3 - 2 * a), q = b * b * (3 - 2 * b), h = (X: number, Y: number) => hash(X % n, Y % n, s); return (h(i, j) * (1 - p) + h(i + 1, j) * p) * (1 - q) + (h(i, j + 1) * (1 - p) + h(i + 1, j + 1) * p) * q; };
  const sum = (n: number, s: number) => Float32Array.from({ length: N * N }, (_, k) => { let v = 0, w = 0.5; for (let o = 0; o < 4; o++, w /= 2) v += layer(k % N, Math.floor(k / N), n << o, s + o) * w; return v / 0.9375; });
  const a = sum(4, 1), b = sum(10, 9), px = new Uint8Array(N * N * 4), at = (x: number, y: number) => b[((y + N) % N) * N + ((x + N) % N)], byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px.set([byte(a[y * N + x]), byte(b[y * N + x]), byte(0.5 + (at(x + 1, y) - at(x - 1, y)) * 5), byte(0.5 + (at(x, y + 1) - at(x, y - 1)) * 5)], (y * N + x) * 4);
  const t = new THREE.DataTexture(px, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (kept = t);
}

/** Drawn once: R = contact shade under everything that stands on the ground, G = forest floor around the trees. Costs no draw calls. */
function baked(trees: [THREE.Vector3, number][], roads: THREE.Vector3[][], lite: boolean, JUNGLES: [number, number, number, number][]) {
  const W = lite ? 2048 : 4096, k = W / WIDE, H = Math.round(HALF * 2 * k), c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
  const X = (x: number) => (x / WIDE + 0.5) * W, Y = (z: number) => (z / HALF / 2 + 0.5) * H, blob = (x: number, z: number, r: number, core: number, col: string, a: number) => { const q = g.createRadialGradient(X(x), Y(z), 0, X(x), Y(z), r * k); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(core, `rgba(${col},${a})`); q.addColorStop(core + (1 - core) * 0.45, `rgba(${col},${a * 0.35})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(X(x) - r * k, Y(z) - r * k, r * k * 2, r * k * 2); };
  g.lineCap = g.lineJoin = "round"; for (const [w, a] of [[1.12, 0.1], [0.94, 0.16], [0.8, 0.24]]) { g.strokeStyle = `rgba(255,0,0,${a})`; g.lineWidth = w * k; for (const P of roads) { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(X(p.x), Y(p.z)) : g.moveTo(X(p.x), Y(p.z)))); g.stroke(); } }
  for (const s of BOARD) { const r = s.place ? 1.4 : 0.3; blob(s.lon * U, -s.lat * TALL * U, r * 1.55, 0.58, "255,0,0", 0.75); }
  for (const [x, z] of SITES) blob(x, z, 1.62, 0.6, "255,0,0", 0.85);
  for (const l of plan().lots) blob(l.x, l.z, l.r * 1.75, 0.5, "255,0,0", l.kind === "field" ? 0.35 : 0.8); for (const p of plan().props) blob(p.x, p.z, 0.5, 0.35, "255,0,0", 0.7);
  for (const [v, s] of trees) { blob(v.x + 0.03 * s, v.z - 0.03 * s, 0.46 * s, 0.3, "255,0,0", 0.85); blob(v.x, v.z, 1.35, 0.1, "0,255,0", 0.5); }
  for (const [lon, lat, w, h] of JUNGLES) { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, "rgba(0,0,255,1)"); q.addColorStop(0.7, "rgba(0,0,255,.8)"); q.addColorStop(1, "rgba(0,0,255,0)"); g.save(); g.translate(X(lon * U), Y(-lat * TALL * U)); g.scale(w * 1.15 * U * k, h * 1.15 * TALL * U * k); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); } // B = rainforest
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}

/** JUNGLES is handed over, because land.ts builds on this file */
export function surfaces(info: THREE.Texture, time: { value: number }, trees: [THREE.Vector3, number][], roads: THREE.Vector3[][], lite: boolean, jungles: [number, number, number, number][]) {
  const grain = noise(), marks = baked(trees, roads, lite, jungles), head = "uniform sampler2D info,grain,marks;uniform float time;varying vec3 wp;varying float up;\n", uv = `vec2 q=vec2(wp.x/${WIDE.toFixed(1)}+.5,.5-wp.z/${(HALF * 2).toFixed(3)});`;
  const make = (key: string, o: THREE.MeshStandardMaterialParameters, color: string, normal = "", rough = "") => { const m = new THREE.MeshStandardMaterial(o); m.customProgramCacheKey = () => key; m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { info: { value: info }, grain: { value: grain }, marks: { value: marks }, time });
    s.vertexShader = "varying vec3 wp;varying float up;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;up=normal.y;");
    s.fragmentShader = "#define NORIM\n" + head + s.fragmentShader.replace("#include <color_fragment>", uv + color).replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + normal).replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n" + rough); }; return m; };
  // land: sand at the coast, grass on the plains, dark green under the trees, rock where it is high or steep, snow in the far north
  const ground = make("land", { roughness: 0.92, metalness: 0 }, `
    vec4 k=texture2D(info,q),b=texture2D(marks,q),n1=texture2D(grain,wp.xz*.045),n2=texture2D(grain,wp.xz*.31); float a=n1.r-.5,f=n2.g-.5,y=wp.y;
    vec3 g=mix(${lin("#7fae4a")},${lin("#a9c65f")},smoothstep(-.16,.16,a+f*.25)); g=mix(g,${lin("#5f9a52")},smoothstep(.16,.5,b.g+a*.5+f*.22)); g=mix(g,${lin("#478546")},.7*smoothstep(.55,.95,b.g+f*.4));
    g=mix(g,mix(${lin("#2c7040")},${lin("#4f9a48")},smoothstep(-.2,.2,f+a*.5)),.85*smoothstep(.3,.7,b.b+a*.4+f*.15));
    vec3 dry=mix(${lin("#d2a566")},${lin("#ecd097")},smoothstep(-.2,.2,a*.8+f*.6)); g=mix(g,dry,smoothstep(.34,.66,k.g+a*.35+f*.12));
    vec3 rock=mix(${lin("#8d8f8c")},${lin("#d3cfc0")},smoothstep(-.22,.22,f+a*.4)); g=mix(g,rock,clamp(smoothstep(.5,.85,y+f*.35)+smoothstep(.12,.3,1.-up+f*.1)*step(.34,y),0.,1.));
    g=mix(g,${lin("#f4f8fa")}*(.96+f*.12),max(smoothstep(1.1,1.32,y+f*.25),smoothstep(.4,.62,k.b+a*.3+f*.1)));
    vec3 sand=mix(${lin("#d3b681")},${lin("#f2dfae")},smoothstep(.5,.56,k.r+f*.02))*(1.+f*.16); g=mix(sand,g,smoothstep(.6,.67,k.r+f*.05+a*.03));
    diffuseColor.rgb=g*(1.+f*.2)*mix(vec3(1.),vec3(.52,.56,.58),b.r);`);
  // sea: the soft shelf (alpha of info) carries the depth, the crisp mask the shore line
  const sea = make("sea", { roughness: 0.68, metalness: 0 }, `
    bool out_=q.x<0.||q.x>1.||q.y<0.||q.y>1.; vec4 k=out_?vec4(0.):texture2D(info,q); float b=out_?0.:texture2D(marks,q).r; vec4 n1=texture2D(grain,wp.xz*.03+time*.0012),n2=texture2D(grain,wp.xz*.24+vec2(time*.011,-time*.007));
    float a=n1.r-.5,f=n2.g-.5,d=k.a+a*.10+f*.03; vec3 c=mix(${lin("#1c78a8")},${lin("#258fb9")},smoothstep(-.02,.1,d)); c=mix(c,${lin("#3ab0c6")},smoothstep(.05,.24,d)); c=mix(c,${lin("#62d0cb")},smoothstep(.2,.46,d)); c=mix(c,${lin("#a5e6d6")},.7*smoothstep(.2,.42,k.r+f*.05));
    float w=.375+.014*sin(time*.8+wp.x*.7+wp.z*.5),foam=smoothstep(.04,.008,abs(k.r+f*.05-w))*smoothstep(-.2,.06,f+a*.4); foam+=.45*smoothstep(.03,.005,abs(k.r+f*.06-w+.13))*smoothstep(0.,.2,f);
    c=mix(c,${lin("#eef4ef")},min(1.,foam)*.62); diffuseColor.rgb=c*1.22*(1.-.3*b);`,
    `vec2 s1=texture2D(grain,wp.xz*.16+vec2(time*.012,time*.006)).ba-.5,s2=texture2D(grain,wp.xz*.43+vec2(-time*.016,time*.013)).ba-.5; normal=normalize(normal+(viewMatrix*vec4((s1.x+s2.x*.7)*.34,0.,(s1.y+s2.y*.7)*.34,0.)).xyz);`,
    "roughnessFactor=mix(roughnessFactor,.8,min(1.,foam));");
  return { ground, sea };
}

/** Filmic tone mapping takes colour out of everything. The faces of the spaces are the code of the game, so they get theirs back. */
export function vivid<T extends THREE.Material>(m: T, k = 1.4) { m.customProgramCacheKey = () => "vivid" + k; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>\ndiffuseColor.rgb=max(vec3(0.),mix(vec3(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))),diffuseColor.rgb,${k.toFixed(2)}));`); }; return m; }
