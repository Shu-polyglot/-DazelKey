import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { Kit } from "./kit.ts";
import { GLYPH, type Glyph } from "./look.ts";
import { camera, coinMesh, fine, shoot } from "./studio.ts";

/* Everything that lies on the table of a mini-game or hangs in a menu: little models about one unit wide, photographed once. */
const TOY = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, envMapIntensity: 0.9, side: THREE.DoubleSide });
const DARK = "#2b2326", W = "#fffaf0";
class Clay extends Kit {
  rb(w: number, h: number, d: number, r: number, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return this.add(new RoundedBoxGeometry(w, h, d, 4, r), c, x, y, z, rx, ry, rz); }
  ring(R: number, r: number, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2) { return this.add(new THREE.TorusGeometry(R, r, 12, 36, arc), c, x, y, z, rx, ry, rz); }
  /** a drum whose flat side looks at the camera */
  disc(R: number, d: number, c: string, x = 0, y = 0, z = 0, R2 = R) { return this.add(new THREE.CylinderGeometry(R, R2, d, 40).rotateX(Math.PI / 2), c, x, y, z); }
  pill(r: number, l: number, c: string, x: number, y: number, z = 0, rz = 0, rx = 0) { return this.add(new THREE.CapsuleGeometry(r, l, 6, 16), c, x, y, z, rx, 0, rz); }
  out(f: [number, number][], d: number, c: string, z = 0, bevel = 0.04) { const s = new THREE.Shape(f.map(([x, y]) => new THREE.Vector2(x, y))); return this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4 }), c, 0, 0, z); }
  eyes(x = 0.17, y = 0.06, z = 0.41, r = 0.06) { for (const s of [-1, 1]) this.ball(r, DARK, s * x, y, z, 0.85, 1.15, 0.6).ball(r * 0.34, "#ffffff", s * x + r * 0.25, y + r * 0.45, z + r * 0.55); return this; }
  blush(x = 0.28, y = -0.08, z = 0.36) { for (const s of [-1, 1]) this.ball(0.06, "#f2958c", s * x, y, z, 1, 0.6, 0.35); return this; }
  pair(f: (s: number) => void) { f(-1); f(1); return this; }
  toy() { const m = this.mesh(true); m.material = TOY; return m; }
}
type P = (k: Clay) => void;
const mask = (c: string, more: P): P => (k) => { k.ball(0.47, c, 0, 0, 0, 1, 1, 0.8); more(k); };
const smile = (k: Clay, r: number, y: number, up = 1, z = 0.38) => k.add(new THREE.TorusGeometry(r, 0.032, 10, 24, Math.PI).rotateZ(up > 0 ? Math.PI : 0), DARK, 0, y, z, up > 0 ? 0.25 : 0.25);
const tear = (k: Clay) => k.pair((s) => k.ball(0.075, "#45bbc8", s * 0.27, -0.12, 0.33, 0.8, 1.5, 0.7));
const die = (n: number): P => (k) => { k.rb(0.84, 0.84, 0.84, 0.15, W); const pip = (x: number, y: number) => k.ball(n === 1 ? 0.13 : 0.085, n === 1 ? "#c64438" : DARK, x * 0.23, y * 0.23, 0.41, 1, 1, 0.35), A: Record<number, number[][]> = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], 6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]] }; for (const [x, y] of A[n]) pip(x, y); for (const [y, z] of [[0.2, 0.2], [-0.2, -0.2]]) k.ball(0.075, DARK, y, 0.41, z, 1, 0.35, 1).ball(0.075, DARK, 0.41, y, z, 0.35, 1, 1); };
const starPts = (R: number, r: number) => Array.from({ length: 10 }, (_, i): [number, number] => { const a = Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
const hand: P = (k) => { const s = "#f6cfa9"; k.ball(0.25, s, 0.04, -0.14, 0, 1.05, 1, 0.62).pill(0.085, 0.34, s, -0.09, 0.2, 0.03, 0.05).pill(0.075, 0.1, s, 0.07, 0.1, 0.06, -0.06).pill(0.072, 0.07, s, 0.2, 0.06, 0.05, -0.12).pill(0.075, 0.14, s, -0.22, -0.08, 0.05, 0.9).add(new THREE.CylinderGeometry(0.19, 0.22, 0.2, 24), "#c85e55", 0.07, -0.42, 0, 0, 0, 0.06).add(new THREE.CylinderGeometry(0.215, 0.215, 0.07, 24), W, 0.065, -0.33, 0, 0, 0, 0.06); };

const MODEL: Record<string, P> = {
  laugh: mask("#f7c948", (k) => { k.pair((s) => k.add(new THREE.TorusGeometry(0.09, 0.03, 8, 20, Math.PI), DARK, s * 0.18, 0.06, 0.34)).ball(0.2, "#69342f", 0, -0.13, 0.27, 1.1, 0.75, 0.6).ball(0.12, "#d85e53", 0, -0.19, 0.36, 1.1, 0.5, 0.4); tear(k); }),
  shock: mask("#84c7cf", (k) => { k.pair((s) => k.ball(0.11, "#ffffff", s * 0.17, 0.1, 0.31).ball(0.045, DARK, s * 0.17, 0.1, 0.42)).ball(0.13, "#4d3a55", 0, -0.18, 0.32, 0.85, 1.25, 0.5); }),
  cry: mask("#f7c948", (k) => { k.pair((s) => k.add(new THREE.TorusGeometry(0.08, 0.028, 8, 20, Math.PI).rotateZ(Math.PI), DARK, s * 0.18, 0.1, 0.35)); smile(k, 0.12, -0.24, -1, 0.31); tear(k); }),
  clap: (k) => { k.pair((s) => { const c = "#f6cfa9"; k.ball(0.17, c, s * 0.13, -0.05, 0, 0.6, 1.1, 1); for (let i = 0; i < 3; i++) k.pill(0.055, 0.17, c, s * (0.1 + i * 0.045), 0.17 - i * 0.03, 0.09 - i * 0.09, -s * 0.25); k.add(new THREE.CylinderGeometry(0.12, 0.14, 0.16, 20), s < 0 ? "#4b888f" : "#c85e55", s * 0.22, -0.3, 0, 0, 0, s * 0.45); }); for (const a of [-0.7, 0, 0.7]) k.bar([Math.sin(a) * 0.4, 0.05 + Math.cos(a) * 0.36, 0], [Math.sin(a) * 0.5, 0.05 + Math.cos(a) * 0.46, 0], 0.025, "#edb23f"); },
  please: (k) => { k.pair((s) => { const c = "#f6cfa9"; k.ball(0.14, c, s * 0.055, -0.06, 0, 0.55, 1.2, 1).pill(0.065, 0.28, c, s * 0.05, 0.2, 0.02, s * 0.1).add(new THREE.CylinderGeometry(0.11, 0.15, 0.22, 20), "#4b888f", s * 0.13, -0.32, 0, 0, 0, s * 0.35); }); },
  fire: (k) => { k.ball(0.3, "#ee5a2b", 0, -0.14, 0, 1, 1, 0.8).cone(0.27, 0.62, "#ee5a2b", 0, -0.08, 0, 24).cone(0.13, 0.36, "#ee5a2b", -0.2, 0, 0.02, 18).cone(0.12, 0.3, "#ee5a2b", 0.21, -0.02, 0.02, 18).ball(0.19, "#f8b338", 0, -0.2, 0.16, 1, 1, 0.7).cone(0.16, 0.36, "#f8b338", 0, -0.14, 0.17, 20).ball(0.1, "#fff0b0", 0, -0.25, 0.28, 1, 1, 0.6); },
  suitcase: (k) => { k.rb(0.92, 0.62, 0.34, 0.09, "#c96f45", 0, -0.08, 0).ring(0.14, 0.04, "#6b4630", 0, 0.23, 0, 0, 0, 0, Math.PI); for (const x of [-0.26, 0.26]) k.rb(0.09, 0.64, 0.37, 0.03, "#7e4e30", x, -0.08, 0).rb(0.12, 0.09, 0.05, 0.02, "#edb23f", x, 0.02, 0.19); k.disc(0.1, 0.02, "#4b888f", 0, -0.12, 0.18); },
  trophy: (k) => { const g = "#edb23f"; k.add(new THREE.LatheGeometry([[0, -0.08], [0.1, -0.08], [0.27, 0.12], [0.32, 0.46], [0.28, 0.46], [0.22, 0.15], [0, 0.0]].map(([x, y]) => new THREE.Vector2(x, y)), 36), g).cyl(0.05, 0.05, 0.2, g, 0, -0.24, 0, 20).cyl(0.17, 0.21, 0.08, g, 0, -0.3, 0, 28).rb(0.5, 0.18, 0.36, 0.04, "#7e5133", 0, -0.39, 0).pair((s) => k.ring(0.13, 0.034, g, s * 0.33, 0.24, 0)); k.out(starPts(0.13, 0.06), 0.03, W, 0.27, 0.01); },
  ask: (k) => { k.add(new THREE.TorusGeometry(0.19, 0.075, 12, 28, 4.1).rotateZ(-0.95), "#8f7fc4", 0, 0.2, 0).pill(0.075, 0.09, "#8f7fc4", 0, -0.1).ball(0.09, "#8f7fc4", 0, -0.36, 0); },
  hand,
  globe: (k) => { k.ball(0.34, "#3f9ea8", 0, 0.06, 0).ring(0.41, 0.03, "#edb23f", 0, 0.06, 0, 0, 0, -1.9, Math.PI * 1.15).cyl(0.04, 0.04, 0.14, "#8b6248", 0, -0.42, 0, 16).cyl(0.2, 0.25, 0.08, "#8b6248", 0, -0.49, 0, 28); for (const [x, y, sx, sy] of [[-0.12, 0.15, 0.13, 0.09], [0.13, 0.1, 0.09, 0.13], [0.02, -0.1, 0.12, 0.07]]) k.ball(1, "#8fa958", x * 1.02, 0.06 + y * 0.9, Math.sqrt(0.1156 - x * x - y * y) * 0.95, sx, sy, 0.05); },
  album: (k) => { k.rb(0.92, 0.72, 0.14, 0.05, "#47696d").rb(0.88, 0.66, 0.15, 0.03, "#f3e6c8", 0.03, 0, -0.01).rb(0.92, 0.72, 0.04, 0.02, "#547d82", 0, 0, 0.08).rb(0.52, 0.42, 0.03, 0.02, W, 0.04, 0.01, 0.11, 0, 0, 0.07).rb(0.42, 0.28, 0.02, 0.01, "#69bec7", 0.04, 0.04, 0.13, 0, 0, 0.07); },
  podium: (k) => k.rb(0.32, 0.72, 0.36, 0.04, "#edb23f", 0, -0.08, 0).rb(0.3, 0.48, 0.34, 0.04, "#4b888f", -0.32, -0.2, 0).rb(0.3, 0.32, 0.34, 0.04, "#c85e55", 0.32, -0.28, 0).out(starPts(0.09, 0.04), 0.02, W, 0.19, 0.008),
  sign: (k) => { k.bar([0, -0.5, 0], [0, 0.48, 0], 0.05, "#7e5133", 0.05, 16); k.out([[-0.42, 0.13], [0.24, 0.13], [0.42, 0.26], [0.24, 0.4], [-0.42, 0.4]], 0.06, "#c98f5b", 0.02, 0.02).out([[0.4, -0.18], [-0.24, -0.18], [-0.42, -0.05], [-0.24, 0.09], [0.4, 0.09]], 0.06, "#d9a56f", 0.02, 0.02); },
};
MODEL.die5 = die(5);

const INK: Partial<Record<Glyph, string>> = { coin: "#C98A22", star: "#C98A22", ranks: "#C98A22", camera: "#c85e55", hot: "#c85e55", smile: "#5b8354", tired: "#7D6BB0", walk: "#5b8354", start: "#D06A3C", game: "#7D6BB0", all: "#37686e" };
/** An icon, raised on a round enamel badge */
function badge(g: Glyph) {
  const c = INK[g] ?? "#37686e", k = new Clay(); k.disc(0.48, 0.12, "#edc169").disc(0.43, 0.05, c, 0, 0, 0.07); const d = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${GLYPH[g]}"/></svg>`); for (const p of d.paths) for (const s of SVGLoader.createShapes(p)) k.add(new THREE.ExtrudeGeometry(s, { depth: 1.6, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.4, bevelSegments: 2, curveSegments: 6 }).translate(-12, -12, -1).rotateX(Math.PI).scale(0.027, 0.027, 0.027), W, 0, 0, 0.12); return k.toy();
}
const TURN: Record<string, [number, number]> = { hat: [0.25, 0], hand: [0, 0.2], suitcase: [0.15, -0.35], car: [0.15, -0.5], taxi: [0.15, -0.5], chest: [0.3, -0.3], chestup: [0.3, -0.3], box: [0.35, -0.4], trophy: [0.1, -0.2], album: [0.1, 0.4], podium: [0.25, -0.35], drum: [0.5, 0], drumoff: [0.5, 0], globe: [0.12, 0], cactus: [0.1, 0], glass: [0.12, 0], tur: [0.08, -0.25], foxr: [0.08, -0.25], pen: [0.08, -0.25], camera: [0.15, -0.4], star: [0, -0.25], bolt: [0, -0.25], heart: [0, -0.25], key: [0, 0.25], sign: [0.08, -0.25], target: [0, -0.3] };
/** The model itself, for scenes that move */
export const model = (n: string) => fine(() => { const k = new Clay(); MODEL[n](k); return k.toy(); });
export const bakeProp = (n: string): string => fine(() => {
  const wide = n.startsWith("lamp"), g = new THREE.Group(); let o: THREE.Object3D; if (n === "camera") o = camera(); else if (n === "coin") o = coinMesh(0.98); else if (n.startsWith("g:")) o = badge(n.slice(2) as Glyph); else { const k = new Clay(); (MODEL[n] ?? MODEL.ask)(k); o = k.toy(); }
  const [x, y] = n.startsWith("die") ? [0.42, -0.5] : (TURN[n] ?? [0.06, n === "coin" ? 0.42 : -0.16]); g.add(o); g.rotation.set(x, y, 0); return shoot([g], { w: wide ? 360 : 144, h: wide ? 156 : 144, size: wide ? 0.74 : n === "camera" ? 1.32 : 1.2, y: n === "camera" ? 0.04 : 0, lens: 18, keep: true });
});
