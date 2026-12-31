import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Vehicle } from "../core/types.ts";
import { VEHICLE } from "../core/vehicles.ts";
import { FONT, GLYPH, MODE, type Glyph } from "./look.ts";
import type { Stage } from "./stage.ts";
import { vehicle } from "./vehicles.ts";
import { detail } from "./figure.ts";
import { Kit } from "./kit.ts";

/* The photo studio. Boards, cards, coins, tickets and toys of the screen are real models: built from geometry, lit by the same warm sun, and photographed once.
   The pictures are then used by the page (as nine-part frames, card faces, icons), so they cost nothing while the game runs. */
const LOW = -60; // far below the globe
export interface Shoot { /** pixels */ w: number; h?: number; /** units from top to bottom */ size: number; /** middle of the picture */ x?: number; y?: number; /** how far the camera looks down */ tip?: number; /** a lens instead of a flat view */ lens?: number; sky?: string | null; /** the light comes flatter, so relief shows */ rake?: boolean; keep?: boolean }
let R: THREE.WebGLRenderer, ENV: THREE.Texture | null = null;
export function openStudio(s: Stage) { R = s.renderer; ENV = s.scene.environment; }

/** Models for the camera of the studio have all their points; the ones on the globe have about half */
const WORLD = 0.55; detail(WORLD); export function fine<T>(f: () => T): T { detail(1); Kit.fine = true; const r = f(); detail(WORLD); Kit.fine = false; return r; }
export const shoot = (G: THREE.Object3D[], o: Shoot) => still(G, o).toDataURL(o.sky ? "image/jpeg" : "image/png", 0.86);
/** Draws a nine-part picture into a canvas: the corners keep their shape */
export function nine(g: CanvasRenderingContext2D, im: HTMLCanvasElement, x: number, y: number, w: number, h: number, s: number, b: number) { const W = im.width, H = im.height, X = [0, s, W - s, W], Y = [0, s, H - s, H], U = [x, x + b, x + w - b, x + w], V = [y, y + b, y + h - b, y + h]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) g.drawImage(im, X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j], U[i], V[j], U[i + 1] - U[i], V[j + 1] - V[j]); }
/** Surfaces that are also painted on things in the world */
export const SKIN: Record<string, HTMLCanvasElement> = {};
function still(G: THREE.Object3D[], o: Shoot): HTMLCanvasElement {
  const W = o.w, H = o.h ?? o.w, s = new THREE.Scene(), tip = o.tip ?? 0, a = W / H, d = o.lens ? o.size / 2 / Math.tan((o.lens * Math.PI) / 360) : 20, c = o.lens ? new THREE.PerspectiveCamera(o.lens, a, 0.1, 90) : new THREE.OrthographicCamera((-o.size * a) / 2, (o.size * a) / 2, o.size / 2, -o.size / 2, 0.1, 60);
  const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, colorSpace: THREE.SRGBColorSpace }), buf = new Uint8Array(W * H * 4), all = new THREE.Group(), sun = new THREE.DirectionalLight("#fff1da", o.rake ? 1.95 : o.sky ? 1.75 : 2.7), y = o.y ?? 0; all.position.y = LOW; all.add(...G);
  sun.position.set(-3.2, 4.2, o.rake ? 3.2 : 4.5); s.environment = ENV; s.environmentIntensity = o.rake ? 0.3 : 0.42; s.add(all, sun, new THREE.HemisphereLight("#ffffff", "#e9cfae", o.rake ? 0.8 : o.sky ? 0.95 : 1.55)); if (o.sky) s.background = new THREE.Color(o.sky);
  c.position.set(o.x ?? 0, LOW + y + Math.sin(tip) * d, Math.cos(tip) * d); c.lookAt(o.x ?? 0, LOW + y, 0); const old = R.getClearColor(new THREE.Color()), al = R.getClearAlpha(), sh = R.shadowMap.enabled; R.shadowMap.enabled = false; R.setRenderTarget(rt); R.setClearColor(0, 0); R.clear(); R.render(s, c); R.readRenderTargetPixels(rt, 0, 0, W, H, buf); R.setRenderTarget(null); R.setClearColor(old, al); R.shadowMap.enabled = sh; rt.dispose();
  if (!o.keep) all.traverse((x) => { const m = x as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); for (const q of [m.material].flat() as THREE.MeshStandardMaterial[]) if (q.userData.once) { q.map?.dispose(); q.bumpMap?.dispose(); q.metalnessMap?.dispose(); q.roughnessMap?.dispose(); q.dispose(); } });
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d")!, im = g.createImageData(W, H), q = im.data; for (let r = 0; r < H; r++) { const from = (H - 1 - r) * W * 4; for (let i = 0; i < W * 4; i += 4) { const A = buf[from + i + 3], k = A && A < 255 ? 255 / A : 1, to = r * W * 4 + i; q[to] = Math.min(255, buf[from + i] * k); q[to + 1] = Math.min(255, buf[from + i + 1] * k); q[to + 2] = Math.min(255, buf[from + i + 2] * k); q[to + 3] = A; } } g.putImageData(im, 0, 0);
  return cv;
}

/* ---- materials ---- */
const once = <T extends THREE.Material>(m: T) => { m.userData.once = true; return m; };
const tex = (c: HTMLCanvasElement, color = true) => { const t = new THREE.CanvasTexture(c); if (color) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const cloth = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")!] as const; };
const rnd = (n: number) => () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
/** Long grain, a few knots */
function grain(w: number, h: number, base: string, dark: string, lite: string, seed = 5) {
  const [c, g] = cloth(w, h), [b, q] = cloth(w, h), r = rnd(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); q.fillStyle = "#999"; q.fillRect(0, 0, w, h);
  for (let i = 0; i < h / 2.2; i++) { const y = r() * h, a = 1.5 + r() * 5, f = 0.004 + r() * 0.01, p = r() * 9, k = r(); for (const [ctx, st, al] of [[g, k < 0.62 ? dark : lite, 0.1 + r() * 0.24], [q, k < 0.62 ? "#444" : "#ddd", 0.4]] as [CanvasRenderingContext2D, string, number][]) { ctx.globalAlpha = al; ctx.strokeStyle = st; ctx.lineWidth = 0.8 + r() * 2.4; ctx.beginPath(); for (let x = 0; x <= w; x += 12) ctx.lineTo(x, y + Math.sin(x * f + p) * a); ctx.stroke(); } }
  g.globalAlpha = q.globalAlpha = 1; return { map: tex(c), bump: tex(b, false) };
}
/** Fibres and small specks */
function pulp(w: number, h: number, base: string, amount = 1) { const [c, g] = cloth(w, h), r = rnd(3); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < (w * h) / 60; i++) { g.globalAlpha = 0.05 * amount * r(); g.fillStyle = r() < 0.5 ? "#8B6248" : "#ffffff"; g.fillRect(r() * w, r() * h, 1 + r() * 5, 1); } g.globalAlpha = 1; return tex(c); }

/** A flat shape with the size w x h and round corners */
function rounded(w: number, h: number, r: number, notch = 0) {
  const s = new THREE.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  if (notch) { s.lineTo(x, -notch); s.absarc(x, 0, notch, -Math.PI / 2, -Math.PI * 1.5, true); } s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  if (notch) { s.lineTo(-x, notch); s.absarc(-x, 0, notch, Math.PI / 2, -Math.PI / 2, true); } s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false); return s;
}
/** Pictures lie on a shape from corner to corner */
const lay = (g: THREE.BufferGeometry, w: number, h: number) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / w + 0.5; uv[i * 2 + 1] = p.getY(i) / h + 0.5; } g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); return g; };
export function plate(w: number, h: number, r: number, thick: number, round: number, mat: THREE.Material, notch = 0) { const g = new THREE.ExtrudeGeometry(rounded(w - round * 2, h - round * 2, Math.max(0.01, r - round), notch), { depth: thick, bevelEnabled: true, bevelSize: round, bevelThickness: round, bevelSegments: 5, curveSegments: 18 }); lay(g, w, h); return new THREE.Mesh(g, mat); }
const TIP = 0.3, tilt = (...m: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...m); g.rotation.x = -TIP; return g; };

/* ---- frames for the page: nine-part pictures ---- */
const css = (k: string, url: string) => document.documentElement.style.setProperty(k, `url(${url})`);
function board(w: number, h: number, r: number, thick: number, colors: [string, string, string], o: { screws?: boolean; frame?: string } = {}) {
  const G = grain(512, 512, ...colors), m = plate(w, h, r, thick, 0.075, once(new THREE.MeshStandardMaterial({ map: G.map, bumpMap: G.bump, bumpScale: 1.4, roughness: 0.68 }))), L: THREE.Object3D[] = [m];
  if (o.frame) { const f = new THREE.Mesh(lay(new THREE.ShapeGeometry(rounded(w - 0.44, h - 0.44, Math.max(0.05, r - 0.2)), 16), w, h), once(new THREE.MeshStandardMaterial({ map: pulp(256, 256, o.frame), roughness: 0.95 }))); f.position.z = thick + 0.085; const lip = new THREE.Mesh(lay(new THREE.ShapeGeometry(rounded(w - 0.36, h - 0.36, Math.max(0.05, r - 0.16)), 16), w, h), once(new THREE.MeshStandardMaterial({ color: "#5d3f2c", roughness: 1 }))); lip.position.z = thick + 0.08; L.push(lip, f); }
  if (o.screws) for (const x of [-1, 1]) for (const y of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10).scale(1, 1, 0.55), once(new THREE.MeshStandardMaterial({ color: "#C9A45C", metalness: 0.75, roughness: 0.32 }))); b.position.set(x * (w / 2 - 0.23), y * (h / 2 - 0.23), thick + 0.08); L.push(b); }
  return tilt(...L);
}
const enamel = (c: string) => tilt(plate(3, 1.2, 0.58, 0.16, 0.16, once(new THREE.MeshStandardMaterial({ color: c, roughness: 0.34, envMapIntensity: 1.6 }))));
const card = (c: string, w = 2.4, h = 2.4, r = 0.3, notch = 0) => tilt(plate(w, h, r, 0.14, 0.05, once(new THREE.MeshStandardMaterial({ map: pulp(256, 256, c), roughness: 0.93 })), notch));
export const coinMesh = (s = 1, seg = 36) => { const k = new THREE.Group(), gold = new THREE.MeshStandardMaterial({ color: "#EDB23F", metalness: 0.72, roughness: 0.28, envMapIntensity: 1.5 }), pale = new THREE.MeshStandardMaterial({ color: "#F8D27A", metalness: 0.6, roughness: 0.3, envMapIntensity: 1.5 }); k.add(new THREE.Mesh(new THREE.LatheGeometry([[0, 0.05], [0.36, 0.05], [0.38, 0.09], [0.46, 0.09], [0.5, 0.05], [0.5, -0.05], [0.46, -0.09], [0.38, -0.09], [0.36, -0.05], [0, -0.05]].map(([x, y]) => new THREE.Vector2(x, y)), seg).rotateX(Math.PI / 2), gold)); const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? 0.11 : 0.25; st[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); } const e = new THREE.ExtrudeGeometry(st, { depth: 0.13, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 1 }).translate(0, 0, -0.065); k.add(new THREE.Mesh(e, pale)); k.scale.setScalar(s); return k; };
/** A coin with one shape and vertex colours, for the many that jump in the world */
export function coinShape() { const g = coinMesh(1, 18), L: THREE.BufferGeometry[] = []; g.children.forEach((m, i) => { const q = (m as THREE.Mesh).geometry.toNonIndexed(); q.deleteAttribute("uv"); const c = new THREE.Color(i ? "#FFE09A" : "#EDB23F"), a = new Float32Array(q.attributes.position.count * 3); for (let k = 0; k < a.length; k += 3) a.set([c.r, c.g, c.b], k); q.setAttribute("color", new THREE.BufferAttribute(a, 3)); L.push(q); }); return mergeGeometries(L); }

/** Frames, coins and wooden discs, once at the start */
export function skins() {
  const sq = (g: THREE.Object3D, w = 216) => shoot([g], { w, size: 2.56, rake: true }); SKIN.tray = still([board(2.4, 2.4, 0.34, 0.2, ["#8B6248", "#5a3a27", "#B98C66"], { frame: "#F7F3EA" })], { w: 216, size: 2.56, rake: true }); SKIN.pink = still([card("#D8647C", 2.4, 2.4, 0.9)], { w: 216, size: 2.56, rake: true });
  css("--s-wood", sq(board(2.4, 2.4, 0.34, 0.2, ["#A9774F", "#6d4630", "#D9AC7C"], { screws: true }))); css("--s-sign", sq(board(2.4, 2.4, 0.3, 0.22, ["#8B6248", "#5a3a27", "#B98C66"]))); css("--s-tray", sq(board(2.4, 2.4, 0.34, 0.2, ["#8B6248", "#5a3a27", "#B98C66"], { frame: "#F7F3EA" })));
  css("--s-paper", sq(card("#FBF7EE"))); css("--s-sun", sq(card("#F6D9A2"))); css("--s-pinkc", sq(card("#D8647C"))); css("--s-ink", sq(card("#35454D"))); css("--s-ticket", shoot([card("#FBF7EE", 3.4, 2.4, 0.2, 0.17)], { w: 306, h: 216, size: 2.56, rake: true }));
  const pillY = { w: 270, h: 118, size: 1.36, rake: true }; css("--s-btn", shoot([enamel("#A5304B")], pillY)); css("--s-btn2", shoot([enamel("#F4E8CF")], pillY)); css("--s-btn3", shoot([enamel("#235F7C")], pillY)); css("--s-btn0", shoot([enamel("#CDC3AE")], pillY));
  // a folded ribbon
  const rib = (c: string, d: string) => { const g = new THREE.Group(), M = (x: string) => once(new THREE.MeshStandardMaterial({ color: x, roughness: 0.62, side: THREE.DoubleSide })), n = 40, w = 5, pos: number[] = [], ix: number[] = []; for (let i = 0; i <= n; i++) { const u = i / n, x = (u - 0.5) * w, z = Math.sin(u * Math.PI) * 0.34; pos.push(x, 0.5, z, x, -0.5, z); if (i < n) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); b.setIndex(ix); b.computeVertexNormals(); g.add(new THREE.Mesh(b, M(c)));
    for (const s of [-1, 1]) { const t = new THREE.Shape(); t.moveTo(0, 0.5); t.lineTo(1.05 * s, 0.5); t.lineTo(0.72 * s, 0); t.lineTo(1.05 * s, -0.5); t.lineTo(0, -0.5); const e = new THREE.Mesh(new THREE.ShapeGeometry(t), M(d)); e.position.set(s * 2.0, -0.17, -0.3); e.rotation.y = -s * 0.3; g.add(e); } g.rotation.x = -0.12; return g; };
  css("--s-ribbon", shoot([rib("#D8647C", "#9c3c55")], { w: 480, h: 116, size: 1.5, y: -0.05, rake: true })); css("--s-gold", shoot([rib("#EDB451", "#b57b24")], { w: 480, h: 116, size: 1.5, y: -0.05, rake: true })); css("--s-blue", shoot([rib("#4C97B8", "#2c627c")], { w: 480, h: 116, size: 1.5, y: -0.05, rake: true }));
  const c = coinMesh(); c.rotation.set(-0.25, 0.42, 0); css("--s-coin", shoot([c], { w: 128, size: 1.08, rake: true })); const cam = camera(); cam.rotation.set(0.2, -0.42, 0); css("--s-camera", shoot([cam], { w: 128, size: 1.3, y: 0.02 }));
}
const M = (c: string, r = 0.6, m = 0) => once(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }));
/** A travel camera */
export function camera() { const g = new THREE.Group(), b = plate(1.1, 0.72, 0.14, 0.26, 0.05, M("#D8647C", 0.4)); b.position.z = -0.18; const band = plate(1.12, 0.26, 0.06, 0.28, 0.03, M("#F7F3EA", 0.7)); band.position.set(0, -0.02, -0.185); const lens = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.13, 0.0], [0.17, 0.05], [0.24, 0.05], [0.26, 0.0], [0.26, -0.2], [0, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 32).rotateX(Math.PI / 2), M("#35454D", 0.35, 0.4)); lens.position.z = 0.3; const eye = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14).scale(1, 1, 0.4), M("#4C97B8", 0.12, 0.2)); eye.position.z = 0.28; const top = plate(0.36, 0.2, 0.05, 0.18, 0.04, M("#35454D", 0.5)); top.position.set(0, 0.42, -0.14); const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 18), M("#EDB451", 0.35, 0.6)); knob.position.set(0.36, 0.42, -0.02); g.add(b, band, lens, eye, top, knob); return g; }

/* ---- playing cards ---- */
const CW = 2, CH = 2.8;
/** Raised print: light from the upper left, shade on the lower right; the relief also goes into the bump map */
function emboss(g: CanvasRenderingContext2D, q: CanvasRenderingContext2D, f: (c: CanvasRenderingContext2D) => void, fill: string, d = 4) { for (const [dx, dy, s] of [[d, d, "rgba(20,30,34,.42)"], [-d * 0.6, -d * 0.6, "rgba(255,255,255,.75)"], [0, 0, fill]] as [number, number, string][]) { g.save(); g.translate(dx, dy); g.fillStyle = s; f(g); g.restore(); } q.fillStyle = "#fff"; q.filter = "blur(2px)"; f(q); q.filter = "none"; }
const text = (s: string, x: number, y: number, px: number, w = 900) => (c: CanvasRenderingContext2D) => { c.font = `${w} ${px}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, x, y); };
const glyph = (k: Glyph, x: number, y: number, s: number) => (c: CanvasRenderingContext2D) => { c.save(); c.translate(x, y); c.scale(s, s); c.translate(-12, -12); c.fill(new Path2D(GLYPH[k]), "evenodd"); c.restore(); };
interface Print { map: HTMLCanvasElement; bump: HTMLCanvasElement; foil?: HTMLCanvasElement }
function print(w: number, h: number, f: (g: CanvasRenderingContext2D, q: CanvasRenderingContext2D, m: CanvasRenderingContext2D) => void, foil = false): Print { const [map, g] = cloth(w, h), [bump, q] = cloth(w, h), [m, mm] = cloth(w, h); q.fillStyle = "#777"; q.fillRect(0, 0, w, h); mm.fillStyle = "#000"; mm.fillRect(0, 0, w, h); f(g, q, mm); return { map, bump, foil: foil ? m : undefined }; }
function slab(p: Print, rim: string, foil: boolean) {
  const g = new THREE.Group(), body = plate(CW, CH, 0.24, 0.1, 0.045, M(rim, foil ? 0.32 : 0.85, foil ? 0.65 : 0)), f = new THREE.Mesh(lay(new THREE.ShapeGeometry(rounded(CW - 0.13, CH - 0.13, 0.19), 16), CW - 0.13, CH - 0.13), once(new THREE.MeshStandardMaterial({ map: tex(p.map), bumpMap: tex(p.bump, false), bumpScale: 3.2, roughness: foil ? 0.5 : 0.8, ...(p.foil ? { metalnessMap: tex(p.foil, false), metalness: 1 } : {}) }))); f.position.z = 0.15; g.add(body, f); return g;
}
const PW = 400, PH = 560, snapCard = (G: THREE.Object3D[], n = 240) => shoot(G, { w: n, h: Math.round((n * CH) / CW), size: CH, rake: true });
/** Rounded box on the canvas */
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
/** a card seen from the back: a wind rose on a globe. All three kinds of walking cards look the same. */
function cardBack() {
  const p = print(PW, PH, (g, q) => { g.fillStyle = "#2F7597"; g.fillRect(0, 0, PW, PH); g.strokeStyle = "rgba(255,255,255,.13)"; g.lineWidth = 5; for (let i = -PH; i < PW + PH; i += 34) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + PH, PH); g.stroke(); g.beginPath(); g.moveTo(i, PH); g.lineTo(i + PH, 0); g.stroke(); } for (const [c, a] of [[g, "#F7F3EA"], [q, "#fff"]] as [CanvasRenderingContext2D, string][]) { c.strokeStyle = a; c.lineWidth = 9; rr(c, 24, 24, PW - 48, PH - 48, 34); c.stroke(); } g.lineWidth = 3; rr(g, 38, 38, PW - 76, PH - 76, 24); g.stroke(); for (const [x, y] of [[66, 66], [PW - 66, 66], [66, PH - 66], [PW - 66, PH - 66]]) emboss(g, q, glyph("walk", x, y, 1.7), "#F7F3EA", 2); });
  const g = slab(p, "#F7F3EA", false), ball = new THREE.Mesh(new THREE.SphereGeometry(0.56, 36, 24).scale(1, 1, 0.42), M("#79C3DC", 0.45)), rim = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.07, 12, 48), M("#EDB451", 0.3, 0.7)); ball.position.z = rim.position.z = 0.16; g.add(rim, ball); for (let i = 0; i < 8; i++) { const long = i % 2 === 0, s = new THREE.Shape(), L = long ? 0.56 : 0.34; s.moveTo(-0.085, 0); s.lineTo(0, L); s.lineTo(0.085, 0); const e = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.03, bevelSegments: 2 }), M(long ? "#F7F3EA" : "#D8647C", 0.5)); e.position.z = 0.4; e.rotation.z = (-i * Math.PI) / 4; g.add(e); } const hub = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 12), M("#EDB451", 0.3, 0.7)); hub.position.z = 0.46; g.add(hub); return snapCard([g]);
}
/** 1, 2 or 3 steps: a big raised number over a path with as many stones */
function cardStep(n: number) {
  const C = [["#BFE3C0", "#7DBB72", "#4E8F56"], ["#F9DFA9", "#EDB451", "#B97B22"], ["#F6C3BC", "#E07D78", "#A9434F"]][n - 1];
  const p = print(PW, PH, (g, q) => { g.fillStyle = "#FBF7EE"; g.fillRect(0, 0, PW, PH); rr(g, 24, 24, PW - 48, PH - 48, 34); g.save(); g.clip(); g.fillStyle = C[0]; g.fillRect(0, 0, PW, PH); g.fillStyle = "#FBF1CF"; g.beginPath(); g.arc(306, 104, 44, 0, 7); g.fill(); g.fillStyle = C[1]; g.beginPath(); g.moveTo(0, 330); g.bezierCurveTo(120, 270, 230, 390, 400, 300); g.lineTo(400, 560); g.lineTo(0, 560); g.fill(); g.fillStyle = C[2]; g.beginPath(); g.moveTo(0, 440); g.bezierCurveTo(150, 400, 260, 470, 400, 420); g.lineTo(400, 560); g.lineTo(0, 560); g.fill(); g.restore(); for (const c of [g, q]) { c.strokeStyle = c === g ? C[2] : "#fff"; c.lineWidth = 7; rr(c, 24, 24, PW - 48, PH - 48, 34); c.stroke(); } emboss(g, q, text(String(n), 200, 226, 290), "#FFFDF6", 8); g.lineWidth = 5; g.lineJoin = "round"; g.strokeStyle = "#28343A"; g.font = `900 290px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.strokeText(String(n), 200, 226); });
  const g = slab(p, "#F7F3EA", false); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 0.5, s = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.12, 28).rotateX(Math.PI / 2 - 0.55), M("#F7F3EA", 0.6)); s.position.set(x, -0.98 + (i % 2) * 0.07, 0.22); g.add(s); } return snapCard([g]);
}
const REACH: Record<Vehicle, string> = { train: "4–6", taxi: "1–3", heli: "8", plane: "✈", balloon: "3–8", coach: "HOT" };
const ART: Record<Vehicle, [string, string, string]> = { train: ["#F8D9A0", "#86B777", "#4F8557"], taxi: ["#FBE3B0", "#E8B25C", "#9b6a3f"], heli: ["#BFE4EC", "#77B9A0", "#3E7F6B"], plane: ["#A9DCEF", "#F7F3EA", "#6FB4D3"], balloon: ["#F9CFC1", "#F1A98F", "#8FBF76"], coach: ["#5B4B8A", "#8A6BB0", "#33305e"] };
/** The six vehicle cards: a poster in a golden frame, with the vehicle itself standing out of the picture */
function cardRide(v: Vehicle) {
  const V = VEHICLE[v], A = ART[v], ink = MODE[V.mode].dark;
  const p = print(PW, PH, (g, q, m) => {
    const gold = g.createLinearGradient(0, 0, PW, PH); for (const [a, c] of [[0, "#F9DE96"], [0.28, "#D29B38"], [0.46, "#FBEBB6"], [0.7, "#C98F2E"], [1, "#F4D07C"]] as [number, string][]) gold.addColorStop(a, c); g.fillStyle = gold; g.fillRect(0, 0, PW, PH); m.fillStyle = "#c8c8c8"; m.fillRect(0, 0, PW, PH); rr(m, 30, 30, PW - 60, PH - 60, 30); m.fillStyle = "#000"; m.fill();
    rr(g, 30, 30, PW - 60, PH - 60, 30); g.save(); g.clip(); g.fillStyle = A[0]; g.fillRect(0, 0, PW, PH); // rays, hills, ground
    g.globalAlpha = 0.35; g.fillStyle = "#fff"; for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; g.beginPath(); g.moveTo(200, 230); g.arc(200, 230, 480, a, a + 0.32); g.fill(); } g.globalAlpha = 1;
    if (v === "coach") { g.fillStyle = "#FCE9A8"; for (let i = 0; i < 26; i++) { const x = (i * 97) % 380, y = (i * 61) % 300; g.beginPath(); g.arc(x + 10, y + 30, 1.6 + (i % 3), 0, 7); g.fill(); } } if (v === "plane" || v === "heli") { g.fillStyle = "#fff"; for (const [x, y, s] of [[90, 110, 30], [310, 170, 24], [120, 330, 34]]) for (const [a, b, c] of [[0, 0, 1], [-1, 0.25, 0.7], [1, 0.25, 0.7]]) { g.beginPath(); g.arc(x + a * s, y + b * s, s * c, 0, 7); g.fill(); } }
    g.fillStyle = A[1]; g.beginPath(); g.moveTo(0, 350); g.bezierCurveTo(100, 300, 180, 370, 400, 310); g.lineTo(400, 560); g.lineTo(0, 560); g.fill(); g.fillStyle = A[2]; g.beginPath(); g.moveTo(0, 410); g.bezierCurveTo(160, 380, 260, 430, 400, 396); g.lineTo(400, 560); g.lineTo(0, 560); g.fill(); g.restore();
    for (const [c, s] of [[g, "rgba(90,58,20,.7)"], [q, "#222"]] as [CanvasRenderingContext2D, string][]) { c.strokeStyle = s; c.lineWidth = 4; rr(c, 30, 30, PW - 60, PH - 60, 30); c.stroke(); }
    g.fillStyle = "#FBF7EE"; rr(g, 46, 424, PW - 92, 92, 24); g.fill(); q.fillStyle = "#bbb"; rr(q, 46, 424, PW - 92, 92, 24); q.fill(); if (v === "coach") emboss(g, q, glyph("star", 200, 470, 3.4), "#D8647C", 3); else emboss(g, q, v === "plane" ? glyph("plane", 200, 470, 3.2) : text(REACH[v], 200, 474, 78), ink, 4);
    m.fillStyle = "#b0b0b0"; m.beginPath(); m.arc(322, 82, 46, 0, 7); m.fill(); g.fillStyle = "#EDB23F"; g.beginPath(); g.arc(322, 82, 46, 0, 7); g.fill(); g.strokeStyle = "#B77A1E"; g.lineWidth = 6; g.beginPath(); g.arc(322, 82, 41, 0, 7); g.stroke(); emboss(g, q, text(String(V.price), 322, 85, 50), "#4a2f0a", 2); }, true);
  const g = slab(p, "#E2B04E", true), car = vehicle(V.mode), box = new THREE.Box3(), pose: Record<Vehicle, [number, number]> = { train: [-0.85, 0.3], taxi: [-0.75, 0.3], heli: [-0.8, 0.22], plane: [-0.95, 0.42], balloon: [0.3, 0.05], coach: [-0.8, 0.28] }, [ry, rx] = pose[v]; const inner = new THREE.Group(); inner.add(car); car.rotation.set(0, ry, 0); inner.rotation.x = rx; inner.updateMatrixWorld(true); box.setFromObject(inner); const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), k = Math.min(1.45 / s.x, 1.45 / s.y), out = new THREE.Group(); inner.position.sub(c); out.add(inner); out.scale.set(k, k, k * 0.45); out.position.set(-0.04, 0.12, 0.5); g.add(out); return snapCard([g]);
}
/** Card pictures as style variables: --c-back, --c-1, --c-train … */
export function cards() { fine(() => { css("--c-back", cardBack()); for (const n of [1, 2, 3]) css(`--c-${n}`, cardStep(n)); for (const v of Object.keys(ART) as Vehicle[]) css(`--c-${v}`, cardRide(v)); }); }

/* ---- pictures of whole scenes ---- */
const lump = (c: string, x: number, y: number, z: number, sx: number, sy: number, sz: number) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), M(c, 0.95)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; };
const puff = (x: number, y: number, z: number, s: number) => [[-0.9, 0, 0.62], [0, 0.25, 0.95], [0.95, 0, 0.7]].map(([a, b, r]) => lump("#ffffff", x + a * s, y + b * s, z, r * s, r * s * 0.8, r * s * 0.7));
const tree = (x: number, y: number, z: number, s: number, c: string) => { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.5, 10), M("#8B6248", 0.9)); t.position.y = 0.25; g.add(t, lump(c, 0, 0.78, 0, 0.42, 0.46, 0.42)); g.position.set(x, y, z); g.scale.setScalar(s); return g; };
/** Backdrops of the pages between the scenes: a model landscape at the bottom, open sky above for the words */
export function backdrops(sights: THREE.Object3D[]) {
  const D: [string, string, string, string, string][] = [["day", "#69BDE9", "#9BCB6B", "#7DB857", "#4f9e45"], ["gold", "#F6C56A", "#E8A95A", "#D98F4B", "#B9773A"], ["mini", "#7FD0C0", "#F2D28C", "#E7B96A", "#4f9e45"], ["bad", "#8FA7BD", "#7C95A0", "#667F8C", "#4f6d6a"]];
  D.forEach(([k, sky, a, b, t], i) => { const G: THREE.Object3D[] = [lump(a, -2.6, -3.9, -3, 5.4, 2.9, 2), lump(b, 3, -4.1, -1.6, 5.6, 2.8, 2), lump(a, 0, -5.4, 0.8, 7, 2.7, 2), ...puff(-3.2, 2.9, -4, 0.75), ...puff(3.1, 3.5, -4, 0.6), ...puff(1.2, 1.3, -6, 0.42), tree(-3.4, -2, 0, 1.25, t), tree(-2.5, -2.4, 1, 0.95, t), tree(3.3, -2.2, 0.6, 1.2, t)], s = sights[i]; if (s) { s.position.set(i % 2 ? 1.5 : -0.9, -2.5, 0.4); s.scale.setScalar(1.25); G.push(s); } css("--d-" + k, shoot(G, { w: 800, size: 9, tip: 0.06, lens: 24, sky })); });
}
/** The winners' steps: the best stands highest, the same place shares a height */
export function podium(people: THREE.Object3D[], ranks: number[], colors: string[]) {
  const n = people.length, G: THREE.Object3D[] = [], at = ranks.map((_, i) => i).sort((a, b) => ranks[a] - ranks[b]), X = [0, -1.12, 1.12, 2.24], mid = n === 2 ? 0.56 : n === 4 ? -0.56 : 0; at.forEach((p, k) => { const r = ranks[p], h = [1.05, 0.72, 0.46, 0.26][r - 1], x = X[k] + (n === 2 ? 0.56 : mid), b = plate(1.06, h, 0.07, 0.8, 0.05, M(colors[p], 0.55)); b.position.set(x, h / 2, -0.45); const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; g.fillStyle = "#FBF7EE"; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.fillStyle = "#28343A"; text(String(r), 64, 68, 92)(g); const d = new THREE.Mesh(new THREE.CircleGeometry(Math.min(0.2, h * 0.4), 32), once(new THREE.MeshStandardMaterial({ map: tex(c), transparent: true, roughness: 0.8 }))); d.position.set(x, h / 2, 0.46); const f = people[p]; f.position.set(x, h + 0.02, 0); f.scale.setScalar(1.15); G.push(b, d, f); });
  const w = n * 1.12 + 0.5, base = plate(w, 0.16, 0.07, 1.3, 0.04, M("#8B6248", 0.8)); base.position.set(0, -0.08, -0.7); G.push(base); return shoot(G, { w: 150 + n * 145, h: 440, size: 2.75, y: 1.1, tip: 0.1, lens: 20 });
}
/** Globi, the host: a small globe with a cap, a face and two hands */
export function host() {
  const g = new THREE.Group(), add = (o: THREE.BufferGeometry, c: string, x: number, y: number, z: number, r = 0.6) => { const m = new THREE.Mesh(o, M(c, r)); m.position.set(x, y, z); g.add(m); return m; }, S = (r: number, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 32, 20).scale(sx, sy, sz); add(S(1), "#43A5D8", 0, 0, 0, 0.35);
  for (const [x, y, sx, sy, a] of [[-0.62, 0.42, 0.34, 0.22, 0.4], [0.7, 0.3, 0.26, 0.34, -0.2], [0.42, -0.62, 0.34, 0.2, 0.5], [-0.6, -0.5, 0.24, 0.2, 0]]) { const z = Math.sqrt(Math.max(0.05, 1 - x * x - y * y)); add(S(1, sx, sy, 0.12), "#8FC45C", x * 0.97, y * 0.97, z * 0.93).rotation.set(-y * 1.1, x * 1.1, a); }
  for (const s of [-1, 1]) { add(S(0.13, 0.8, 1.15, 0.5), "#28343A", s * 0.27, 0.1, 0.97, 0.2); add(S(0.04), "#ffffff", s * 0.27 + 0.04, 0.16, 1.05); add(S(0.13, 1, 0.6, 0.3), "#F29C9C", s * 0.5, -0.13, 0.87); add(S(0.2), "#FBF7EE", s * 1.12, -0.25 + (s > 0 ? 0.7 : 0), 0.35); } add(new THREE.TorusGeometry(0.16, 0.035, 8, 20, Math.PI).rotateZ(Math.PI), "#28343A", 0, -0.08, 1);
  add(new THREE.SphereGeometry(0.72, 32, 14, 0, 7, 0, 1.35), "#D8647C", 0, 0.52, 0); add(new THREE.CylinderGeometry(0.62, 0.7, 0.08, 32).scale(1, 1, 1), "#FBF7EE", 0, 0.66, 0); add(S(0.5, 1, 0.12, 0.8), "#B5435F", 0, 0.66, 0.6); add(S(0.09), "#EDB451", 0, 1.26, 0); css("--s-host", shoot([g], { w: 224, size: 2.75, y: 0.12, tip: 0.05, rake: true }));
}
