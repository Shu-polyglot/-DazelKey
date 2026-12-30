import * as THREE from "three";
import { Kit } from "./kit.ts";

/* Four original travelers. Each has their own hair, build, outfit and luggage, so they read as different people even as silhouettes. */
export const CHARA = [
  { name: "Rosa", color: "#ff6b57", dark: "#d8432f", skin: "#8d5636", hair: "#2f1c18" },
  { name: "Finn", color: "#14b3a4", dark: "#0b8277", skin: "#f3c9a5", hair: "#c4572a" },
  { name: "Nia", color: "#8a5cf0", dark: "#6238c4", skin: "#d59b6c", hair: "#1f1a2e" },
  { name: "Otto", color: "#ffc72e", dark: "#d99500", skin: "#efb98f", hair: "#75655c" },
] as const;

export interface Limbs { inner: THREE.Group; arms: THREE.Group[]; legs: THREE.Group[]; head: THREE.Group }
export const limbs = (g: THREE.Object3D) => g.userData.limbs as Limbs;

/** About 1 unit tall, feet at the origin, looking along +z */
export function makeTraveler(ch: number): THREE.Group {
  const c = CHARA[ch], root = new THREE.Group(), inner = new THREE.Group(), leg = 0.27 * (ch === 1 ? 1.22 : ch === 3 ? 0.82 : 1), wide = ch === 3 ? 1.28 : ch === 1 ? 0.92 : 1; root.add(inner);
  const part = (k: Kit, x = 0, y = 0, z = 0, to: THREE.Object3D = inner) => { const g = new THREE.Group(); g.position.set(x, y, z); g.add(k.mesh()); to.add(g); return g; };

  // legs: trousers or bare knees, then boots
  const pants = ["#fff1df", "#3b4a63", "#2d2750", "#4d6a8c"][ch], boot = ["#7a3b2c", "#e9e2d3", "#c98f4a", "#6b4630"][ch];
  const legs = [-1, 1].map((s) => { const k = new Kit(), bare = ch === 1; k.bar([0, 0, 0], [0, -leg * (bare ? 0.5 : 0.78), 0], 0.058 * (bare ? 1.15 : 1), pants); if (bare) k.bar([0, -leg * 0.45, 0], [0, -leg * 0.85, 0], 0.042, c.skin); k.cyl(0.056, 0.06, leg * 0.3, boot, 0, -leg * 0.94, 0).ball(0.068, boot, 0, -leg + 0.042, 0.03, 0.92, 0.62, 1.4); return part(k, s * 0.075 * wide, leg, 0); });

  // torso
  const b = new Kit(), top = leg + 0.27, tube = (pts: [number, number][], col: string) => b.add(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 26).scale(wide, 1, 0.82 * (ch === 3 ? 1.2 : 1)), col, 0, leg - 0.02, 0);
  if (ch === 0) { tube([[0, 0], [0.215, 0], [0.205, 0.03], [0.125, 0.16], [0.13, 0.25], [0.08, 0.3], [0, 0.31]], c.color); b.add(new THREE.TorusGeometry(0.125, 0.018, 8, 28).rotateX(Math.PI / 2).scale(1, 1, 0.84), "#fff1df", 0, leg + 0.14, 0); b.bar([-0.1, top, 0.07], [0.09, leg + 0.1, 0.125], 0.012, "#4a2b20").box(0.1, 0.07, 0.05, "#37394a", 0.09, leg + 0.05, 0.12).cyl(0.026, 0.026, 0.03, "#9fd7ea", 0.09, leg + 0.085, 0.165); }
  else if (ch === 1) { tube([[0, 0], [0.13, 0], [0.135, 0.06], [0.145, 0.22], [0.09, 0.3], [0, 0.31]], c.color); b.box(0.29, 0.045, 0.01, "#ffffff", 0, leg + 0.1, 0.112).box(0.26, 0.27, 0.13, "#d9793a", 0, leg + 0.01, -0.17).box(0.18, 0.12, 0.05, "#b95f27", 0, leg + 0.03, -0.25).add(new THREE.CapsuleGeometry(0.055, 0.22, 6, 14).rotateZ(Math.PI / 2), "#f2e3b8", 0, top + 0.06, -0.17); for (const s of [-1, 1]) b.bar([s * 0.085, top - 0.01, 0.07], [s * 0.1, leg + 0.05, 0.118], 0.014, "#8a4a20"); }
  else if (ch === 2) { tube([[0, 0], [0.12, 0], [0.125, 0.2], [0, 0.28]], "#f4ecff"); tube([[0.235, 0.075], [0.225, 0.1], [0.13, 0.26], [0.075, 0.315]], c.color); tube([[0.238, 0.07], [0.232, 0.1]], "#ffd9f0"); tube([[0.197, 0.155], [0.18, 0.18]], "#ffd9f0"); }
  else { tube([[0, 0], [0.15, 0], [0.17, 0.08], [0.155, 0.22], [0.09, 0.3], [0, 0.31]], c.color); b.bar([0, leg + 0.02, 0.165], [0, top - 0.03, 0.12], 0.009, c.dark); for (const y of [0.07, 0.14]) b.ball(0.014, "#7a4b00", 0.035, leg + y, 0.17); for (const s of [-1, 1]) b.box(0.08, 0.06, 0.03, c.dark, s * 0.11, leg + 0.03, 0.13); }
  b.cyl(0.05, 0.055, 0.07, c.skin, 0, top, 0); inner.add(b.mesh());

  // arms, hanging from the shoulders
  const sleeve = ch === 2 ? "#f4ecff" : c.color;
  const arms = [-1, 1].map((s) => { const k = new Kit(), out = s * 0.075; k.ball(0.05, sleeve).bar([0, 0, 0], [out * 0.55, -0.11, 0.01], 0.043, sleeve, 0.04).bar([out * 0.5, -0.1, 0.01], [out, -0.2, 0.025], 0.032, ch === 3 ? sleeve : c.skin).ball(0.04, c.skin, out, -0.225, 0.03); if (ch === 3 && s === 1) k.box(0.06, 0.15, 0.19, "#a85a36", out, -0.41, 0.03).box(0.065, 0.025, 0.195, "#ffe2a3", out, -0.35, 0.03).bar([out, -0.265, -0.02], [out, -0.265, 0.08], 0.01, "#5d2f1c"); return part(k, s * 0.135 * wide, top - 0.045, 0); });

  // head
  const h = new Kit(), H = 0.165; h.ball(H, c.skin, 0, 0, 0, 0.96, 1.06, 0.94); for (const s of [-1, 1]) h.ball(0.034, c.skin, s * 0.157, -0.01, 0, 0.6, 1, 0.9);
  for (const s of [-1, 1]) { h.ball(0.0185, "#2a1d24", s * 0.058, 0.005, 0.146, 0.85, 1.35, 0.5).ball(0.006, "#ffffff", s * 0.058 + 0.006, 0.015, 0.156).ball(0.026, ch === 0 ? "#b5553f" : "#f58f7c", s * 0.098, -0.047, 0.117, 1.1, 0.65, 0.4); h.bar([s * 0.034, 0.053 + (ch === 1 ? 0.008 : 0), 0.151], [s * 0.084, 0.05, 0.136], 0.0085, c.hair); }
  h.ball(0.019, c.skin, 0, -0.022, 0.16, 0.9, 1, 1);
  if (ch !== 3) h.add(new THREE.TorusGeometry(0.036, 0.0075, 6, 14, Math.PI * 0.8), "#7a2f2b", 0, -0.047, 0.143, 0, 0, Math.PI * 1.1);
  const cap = (r: number, deep: number, tilt: number) => h.add(new THREE.SphereGeometry(r, 26, 16, 0, Math.PI * 2, 0, deep).scale(1, 1.05, 1), c.hair, 0, 0.012, -0.012, tilt);
  if (ch === 0) { // big curls and a headband
    const n = 34, up = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < n; i++) { const y = 1 - (i / n) * 1.55, q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(i * up) * q, z = Math.sin(i * up) * q; if (z > 0.35 && y < 0.62) continue; h.ball(0.078 + (i % 3) * 0.008, c.hair, x * 0.205, 0.045 + y * 0.18, z * 0.19 - 0.03); }
    h.add(new THREE.TorusGeometry(0.17, 0.021, 8, 32, Math.PI).rotateX(-0.42), "#ffe08a", 0, 0.075, 0.04);
  } else if (ch === 1) { // swept-up quiff, round glasses
    cap(0.176, 1.5, -0.42); for (const [x, y, z, r, s] of [[-0.06, 0.18, 0.09, 0.075, 0.24], [0.03, 0.2, 0.1, 0.085, 0.29], [0.1, 0.17, 0.06, 0.07, 0.23], [0.0, 0.18, 0.0, 0.09, 0.22]]) h.add(new THREE.ConeGeometry(r, s, 9).translate(0, s * 0.22, 0), c.hair, x, y, z, 0.35, 0, -0.42);
    for (const s of [-1, 1]) h.add(new THREE.TorusGeometry(0.043, 0.008, 6, 20), "#273043", s * 0.058, 0.004, 0.16); h.bar([-0.017, 0.006, 0.165], [0.017, 0.006, 0.165], 0.007, "#273043");
  } else if (ch === 2) { // high ponytail
    cap(0.178, 1.62, -0.5); h.ball(0.058, "#ff9ed2", 0, 0.2, -0.075, 1.1, 0.7, 1.1); let y = 0.24, z = -0.1; for (let i = 0; i < 11; i++) { const t = i / 10; h.ball(0.085 * Math.sin(0.55 + t * 2.35), c.hair, Math.sin(t * 3) * 0.02, y, z); y -= -0.045 + t * 0.105; z -= 0.045 * (1 - t * 0.85); }
    for (const s of [-1, 1]) h.ball(0.045, c.hair, s * 0.115, 0.095, 0.095, 0.9, 1.3, 0.7).ball(0.017, "#ffd34d", s * 0.165, -0.06, 0);
  } else { // wide sun hat, full beard and moustache
    h.add(new THREE.SphereGeometry(0.15, 22, 14).scale(1.08, 1.0, 0.78), c.hair, 0, -0.085, 0.045).ball(0.05, c.hair, -0.036, -0.055, 0.155, 1.05, 0.55, 0.6).ball(0.05, c.hair, 0.036, -0.055, 0.155, 1.05, 0.55, 0.6); cap(0.172, 1.45, -0.3);
    h.cyl(0.3, 0.31, 0.022, "#f7e2a6", 0, 0.085, 0, 34).add(new THREE.SphereGeometry(0.168, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.95, 1), "#f7e2a6", 0, 0.1, 0).cyl(0.171, 0.174, 0.045, c.dark, 0, 0.103, 0, 30);
  }
  const head = part(h, 0, top + 0.2, 0.005);
  root.userData.limbs = { inner, arms, legs, head } satisfies Limbs; return root;
}

/** Little propeller-free jet used by the flight routes and by travelers */
export function makePlane(color: string) {
  const k = new Kit(); k.add(new THREE.CapsuleGeometry(0.15, 0.62, 8, 16).rotateX(Math.PI / 2), "#ffffff", 0, 0, 0).add(new THREE.SphereGeometry(0.12, 14, 10).scale(1, 0.7, 1.2), "#7fd3f2", 0, 0.08, 0.26);
  const wing = (w: number, d: number, sweep: number) => { const s = new THREE.Shape(); s.moveTo(0, d / 2); s.lineTo(w, -d * 0.1 - sweep); s.lineTo(w, -d * 0.45 - sweep); s.lineTo(0, -d / 2); return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }).rotateX(Math.PI / 2); };
  for (const m of [1, -1]) k.add(wing(0.72, 0.3, 0.16).scale(m, 1, 1), color, 0, 0.0, 0.05).add(wing(0.28, 0.16, 0.08).scale(m, 1, 1), color, 0, 0.06, -0.36); k.add(new THREE.BoxGeometry(0.035, 0.24, 0.16), color, 0, 0.18, -0.4, -0.3);
  const g = new THREE.Group(); g.add(k.mesh()); return g;
}
