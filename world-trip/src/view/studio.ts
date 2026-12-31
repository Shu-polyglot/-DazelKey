import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Vehicle } from "../core/types.ts";
import { VEHICLE } from "../core/vehicles.ts";
import { FONT } from "./look.ts";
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
const TIP = 0.3; export const tilt = (...m: THREE.Object3D[]) => { const g = new THREE.Group(); g.add(...m); g.rotation.x = -TIP; return g; };

/* ---- frames for the page: nine-part pictures ---- */
export const css = (k: string, url: string) => document.documentElement.style.setProperty(k, `url(${url})`);
export function board(w: number, h: number, r: number, thick: number, colors: [string, string, string], o: { screws?: boolean; frame?: string } = {}) {
  const G = grain(512, 512, ...colors), m = plate(w, h, r, thick, 0.075, once(new THREE.MeshStandardMaterial({ map: G.map, bumpMap: G.bump, bumpScale: 1.4, roughness: 0.68 }))), L: THREE.Object3D[] = [m];
  if (o.frame) { const f = new THREE.Mesh(lay(new THREE.ShapeGeometry(rounded(w - 0.44, h - 0.44, Math.max(0.05, r - 0.2)), 16), w, h), once(new THREE.MeshStandardMaterial({ map: pulp(256, 256, o.frame), roughness: 0.95 }))); f.position.z = thick + 0.085; const lip = new THREE.Mesh(lay(new THREE.ShapeGeometry(rounded(w - 0.36, h - 0.36, Math.max(0.05, r - 0.16)), 16), w, h), once(new THREE.MeshStandardMaterial({ color: "#5d3f2c", roughness: 1 }))); lip.position.z = thick + 0.08; L.push(lip, f); }
  if (o.screws) for (const x of [-1, 1]) for (const y of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10).scale(1, 1, 0.55), once(new THREE.MeshStandardMaterial({ color: "#C9A45C", metalness: 0.75, roughness: 0.32 }))); b.position.set(x * (w / 2 - 0.23), y * (h / 2 - 0.23), thick + 0.08); L.push(b); }
  return tilt(...L);
}
export const enamel = (c: string) => tilt(plate(3, 1.2, 0.58, 0.16, 0.16, once(new THREE.MeshStandardMaterial({ color: c, roughness: 0.34, envMapIntensity: 1.6 }))));
export const card = (c: string, w = 2.4, h = 2.4, r = 0.3, notch = 0) => tilt(plate(w, h, r, 0.14, 0.05, once(new THREE.MeshStandardMaterial({ map: pulp(256, 256, c), roughness: 0.93 })), notch));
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
export const M = (c: string, r = 0.6, m = 0) => once(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }));
/** A travel camera */
export function camera() { const g = new THREE.Group(), b = plate(1.1, 0.72, 0.14, 0.26, 0.05, M("#D8647C", 0.4)); b.position.z = -0.18; const band = plate(1.12, 0.26, 0.06, 0.28, 0.03, M("#F7F3EA", 0.7)); band.position.set(0, -0.02, -0.185); const lens = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.13, 0.0], [0.17, 0.05], [0.24, 0.05], [0.26, 0.0], [0.26, -0.2], [0, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 32).rotateX(Math.PI / 2), M("#35454D", 0.35, 0.4)); lens.position.z = 0.3; const eye = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14).scale(1, 1, 0.4), M("#4C97B8", 0.12, 0.2)); eye.position.z = 0.28; const top = plate(0.36, 0.2, 0.05, 0.18, 0.04, M("#35454D", 0.5)); top.position.set(0, 0.42, -0.14); const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 18), M("#EDB451", 0.35, 0.6)); knob.position.set(0.36, 0.42, -0.02); g.add(b, band, lens, eye, top, knob); return g; }

/* ---- playing cards ---- */
const CW = 2, CH = 2.8;
/** Raised print: light from the upper left, shade on the lower right; the relief also goes into the bump map */
const text = (s: string, x: number, y: number, px: number, w = 900) => (c: CanvasRenderingContext2D) => { c.font = `${w} ${px}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, x, y); };
interface Print { map: HTMLCanvasElement; bump: HTMLCanvasElement; foil?: HTMLCanvasElement }
function print(w: number, h: number, f: (g: CanvasRenderingContext2D, q: CanvasRenderingContext2D, m: CanvasRenderingContext2D) => void, foil = false): Print { const [map, g] = cloth(w, h), [bump, q] = cloth(w, h), [m, mm] = cloth(w, h); q.fillStyle = "#777"; q.fillRect(0, 0, w, h); mm.fillStyle = "#000"; mm.fillRect(0, 0, w, h); f(g, q, mm); return { map, bump, foil: foil ? m : undefined }; }
function slab(p: Print, rim: string, foil: boolean) {
  const g = new THREE.Group(), body = plate(CW, CH, 0.24, 0.1, 0.045, M(rim, foil ? 0.32 : 0.85, foil ? 0.65 : 0)), f = new THREE.Mesh(lay(new THREE.ShapeGeometry(rounded(CW - 0.13, CH - 0.13, 0.19), 16), CW - 0.13, CH - 0.13), once(new THREE.MeshStandardMaterial({ map: tex(p.map), bumpMap: tex(p.bump, false), bumpScale: 3.2, roughness: foil ? 0.5 : 0.8, ...(p.foil ? { metalnessMap: tex(p.foil, false), metalness: 1 } : {}) }))); f.position.z = 0.15; g.add(body, f); return g;
}
const PW = 400, PH = 560, snapCard = (G: THREE.Object3D[], n = 240) => shoot(G, { w: n, h: Math.round((n * CH) / CW), size: CH, rake: true });
/** Rounded box on the canvas */
const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
/* See CARD_STYLE.md: a matte, almost black card; one thick glossy thing in the middle with a rim that changes its colour; a small wide label; the number low on the left; the rest stays empty. */
const HOLO: [number, string][] = [[0, "#FF6FB5"], [0.22, "#A884FF"], [0.44, "#5FD3FF"], [0.62, "#8DF5B8"], [0.8, "#FFE97A"], [1, "#FF8E6E"]];
const holo = (g: CanvasRenderingContext2D, w: number, h: number) => { const q = g.createLinearGradient(0, 0, w, h); for (const [a, c] of HOLO) q.addColorStop(a, c); return q; };
const PEARL = () => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; g.fillStyle = holo(g, 256, 256); g.fillRect(0, 0, 256, 256); return once(new THREE.MeshStandardMaterial({ map: tex(c), metalness: 0.35, roughness: 0.2, envMapIntensity: 1.7 })); };
function ground(label: string, more: (g: CanvasRenderingContext2D, q: CanvasRenderingContext2D) => void, tone = "#1D2030") {
  return print(PW, PH, (g, q) => { g.fillStyle = tone; g.fillRect(0, 0, PW, PH); for (let i = 0; i < 5200; i++) { g.fillStyle = i % 2 ? "rgba(255,255,255,.022)" : "rgba(0,0,0,.05)"; g.fillRect((i * 97.3) % PW, (i * 57.7) % PH, 2, 2); } for (const [c, w, k] of [[g, 6, holo(g, PW, PH)], [q, 6, "#fff"]] as [CanvasRenderingContext2D, number, CanvasGradient | string][]) { c.strokeStyle = k; c.lineWidth = w; rr(c, 17, 17, PW - 34, PH - 34, 38); c.stroke(); } g.fillStyle = "#F3EFE6"; g.textAlign = "left"; g.textBaseline = "middle"; g.font = `800 23px ${FONT}`; g.letterSpacing = "5px"; g.fillText(label, 42, 62); g.letterSpacing = "0px"; more(g, q); });
}
/** Letters with a thin coloured edge, as if printed a hair out of register */
const slip = (g: CanvasRenderingContext2D, q: CanvasRenderingContext2D, s: string, x: number, y: number, px: number) => { for (const [d, c] of [[-3, "#FF6FB5"], [3, "#5FD3FF"], [0, "#FFFDF6"]] as [number, string][]) for (const k of d ? [g] : [g, q]) { k.fillStyle = c; k.textAlign = "left"; k.textBaseline = "alphabetic"; k.font = `900 ${px}px ${FONT}`; k.fillText(s, x + d, y); } };
/** All three kinds of walking cards look the same from behind: a glossy compass */
function cardBack() {
  const g = slab(ground("WALK", (c, q) => slip(c, q, "1 · 2 · 3", 42, 508, 54)), "#2A2E42", false), ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.13, 20, 64), PEARL()), pin = new THREE.Shape(); ring.position.set(0, 0.16, 0.24); g.add(ring); pin.moveTo(0, 0.52); pin.quadraticCurveTo(0.2, 0.08, 0.13, 0); pin.quadraticCurveTo(0, -0.1, -0.13, 0); pin.quadraticCurveTo(-0.2, 0.08, 0, 0.52); for (const [a, c] of [[-0.6, "#FF6F91"], [Math.PI - 0.6, "#F3EFE6"]] as [number, string][]) { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(pin, { depth: 0.08, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.09, bevelSegments: 6, curveSegments: 16 }), M(c, 0.16)); m.position.set(0, 0.16, 0.24); m.rotation.z = a; g.add(m); } return snapCard([g]);
}
/** 1, 2 or 3 steps: glossy footprints and the number */
function cardStep(n: number) {
  const C = ["#8DF5B8", "#FFE07A", "#FF8FB0"][n - 1], g = slab(ground("WALK", (c, q) => slip(c, q, String(n), 40, 512, 190)), "#2A2E42", false); for (let i = 0; i < n; i++) { const f = new THREE.Group(), add = (r: number, x: number, y: number, sx: number, sy: number) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 18).scale(sx, sy, 0.55), M(C, 0.16)); m.position.set(x, y, 0); f.add(m); }, s = i % 2 ? -1 : 1; add(0.2, 0, 0.12, 0.95, 1.25); add(0.15, 0.02 * s, -0.24, 0.95, 1.1); f.position.set(n === 1 ? 0.25 : -0.42 + i * (n === 2 ? 0.85 : 0.52), 0.12 + i * 0.36 - (n - 1) * 0.1, 0.24); f.rotation.z = -0.35 - 0.12 * s; g.add(f); } return snapCard([g]);
}
const REACH: Record<Vehicle, string> = { train: "4–6", taxi: "1–3", heli: "8", plane: "FLY", balloon: "3–8", coach: "HOT" }, INKS: Record<Vehicle, string> = { train: "#1B2B2C", taxi: "#2C2519", heli: "#18283A", plane: "#1A2140", balloon: "#301C2C", coach: "#2A1A3C" };
/** The six vehicle cards: the vehicle alone on dark ground, in front of a glossy ring; its range below, its price in the corner */
function cardRide(v: Vehicle) {
  const V = VEHICLE[v], p = ground(V.name.toUpperCase().split(" ").at(-1)!, (g, q) => { slip(g, q, REACH[v], 42, 508, 92); }, INKS[v]), g = slab(p, "#D8B8F2", true), ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.085, 18, 72), PEARL()); ring.position.set(0.02, 0.2, 0.2); g.add(ring);
  const coin = coinMesh(0.42), cv = document.createElement("canvas"); cv.width = cv.height = 96; const q = cv.getContext("2d")!; q.fillStyle = "#4a2f0a"; q.textAlign = "center"; q.textBaseline = "middle"; q.font = `900 62px ${FONT}`; q.fillText(String(V.price), 48, 52); const nr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), once(new THREE.MeshStandardMaterial({ map: tex(cv), transparent: true }))); coin.scale.multiplyScalar(1); coin.position.set(0.66, 1.08, 0.24); nr.position.set(0.66, 1.08, 0.32); g.add(coin, nr);
  const car = vehicle(V.mode), box = new THREE.Box3(), pose: Record<Vehicle, [number, number]> = { train: [-0.85, 0.3], taxi: [-0.75, 0.3], heli: [-0.8, 0.22], plane: [-0.95, 0.42], balloon: [0.3, 0.05], coach: [-0.8, 0.28] }, [ry, rx] = pose[v]; car.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { const k = (m.material as THREE.MeshStandardMaterial).clone(); k.roughness = 0.24; k.envMapIntensity = 1.4; m.material = once(k); } }); const inner = new THREE.Group(); inner.add(car); car.rotation.set(0, ry, 0); inner.rotation.x = rx; inner.updateMatrixWorld(true); box.setFromObject(inner); const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), k = Math.min(1.5 / s.x, 1.3 / s.y), out = new THREE.Group(); inner.position.sub(c); out.add(inner); out.scale.set(k, k, k * 0.5); out.position.set(0.02, 0.2, 0.55); g.add(out); return snapCard([g]);
}
/** Card pictures as style variables: --c-back, --c-1, --c-train … One job each, so that they can be made between two frames. */
export const CARDS: (() => void)[] = [() => css("--c-back", cardBack()), ...[1, 2, 3].map((n) => () => css(`--c-${n}`, cardStep(n))), ...(Object.keys(REACH) as Vehicle[]).map((v) => () => css(`--c-${v}`, cardRide(v)))];

/* ---- pictures of whole scenes ---- */
export const lump = (c: string, x: number, y: number, z: number, sx: number, sy: number, sz: number) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), M(c, 0.95)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; };
export const puff = (x: number, y: number, z: number, s: number) => [[-0.9, 0, 0.62], [0, 0.25, 0.95], [0.95, 0, 0.7]].map(([a, b, r]) => lump("#ffffff", x + a * s, y + b * s, z, r * s, r * s * 0.8, r * s * 0.7));
export const tree = (x: number, y: number, z: number, s: number, c: string) => { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.5, 10), M("#8B6248", 0.9)); t.position.y = 0.25; g.add(t, lump(c, 0, 0.78, 0, 0.42, 0.46, 0.42)); g.position.set(x, y, z); g.scale.setScalar(s); return g; };
/** Backdrops of the pages between the scenes: a model landscape at the bottom, open sky above for the words */
const SCENES: [string, string, string, string, string][] = [["day", "#69BDE9", "#9BCB6B", "#7DB857", "#4f9e45"], ["gold", "#F6C56A", "#E8A95A", "#D98F4B", "#B9773A"], ["mini", "#7FD0C0", "#D9B26C", "#C3954F", "#4f9e45"], ["bad", "#8FA7BD", "#7C95A0", "#667F8C", "#4f6d6a"]];
export function backdrop(i: number, s: THREE.Object3D) { const [k, sky, a, b, t] = SCENES[i], G: THREE.Object3D[] = [lump(a, -2.6, -3.9, -3, 5.4, 2.9, 2), lump(b, 3, -4.1, -1.6, 5.6, 2.8, 2), lump(a, 0, -5.4, 0.8, 7, 2.7, 2), ...puff(-3.2, 2.9, -4, 0.75), ...puff(3.1, 3.5, -4, 0.6), ...puff(1.2, 1.3, -6, 0.42), tree(-3.4, -2, 0, 1.25, t), tree(-2.5, -2.4, 1, 0.95, t), tree(3.3, -2.2, 0.6, 1.2, t)]; s.position.set(i % 2 ? 1.5 : -0.9, -2.5, 0.4); s.scale.setScalar(1.25); G.push(s); css("--d-" + k, shoot(G, { w: 800, size: 9, tip: 0.06, lens: 24, sky })); }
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
