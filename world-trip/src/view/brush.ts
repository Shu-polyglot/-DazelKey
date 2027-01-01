import * as THREE from "three";
import { DAB, DABS, PAINTS } from "../avatar.ts";

/* Painting on a traveler. Every moving part (head, chest, each half of an arm or leg) has its own field in one picture.
   The head is seen as a ball and the other parts as tubes, so a spot of paint stays where it is, whatever clothes are under it.
   What is kept is not the picture but the list of dabs: part, place, size and color in six signs each. */
export const ZONES = ["head", "chest", "arm0", "arm1", "elbow0", "elbow1", "leg0", "leg1", "knee0", "knee1"] as const;
export const W = 512, H = 704;
/** x, y, width, height in the picture; then from and to: the heights that the field covers; r: the usual thickness */
export const FIELD: { x: number; y: number; w: number; h: number; lo: number; hi: number; r: number }[] = [
  { x: 0, y: 0, w: 512, h: 256, lo: 0.185, hi: 0.95, r: 0.19 }, { x: 0, y: 256, w: 512, h: 192, lo: -0.16, hi: 0.4, r: 0.13 },
  ...[0, 1].map((i) => ({ x: i * 128, y: 448, w: 128, h: 128, lo: -0.15, hi: 0.05, r: 0.05 })), ...[2, 3].map((i) => ({ x: i * 128, y: 448, w: 128, h: 128, lo: -0.19, hi: 0.03, r: 0.045 })),
  ...[0, 1].map((i) => ({ x: i * 128, y: 576, w: 128, h: 128, lo: -0.16, hi: 0.04, r: 0.065 })), ...[2, 3].map((i) => ({ x: i * 128, y: 576, w: 128, h: 128, lo: -0.16, hi: 0.03, r: 0.06 })),
];
/** Brushes, as the radius on the figure; a figure is 1 high */
export const SIZES = [0.008, 0.016, 0.03, 0.055]; export const FILL = 15, WIPE = 63;
export interface Dab { zone: number; /** around, 0..1 */ u: number; /** up, 0..1 */ v: number; size: number; color: number }

const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", AT = new Map([...ABC].map((c, i) => [c, i]));
const q11 = (x: number) => Math.max(0, Math.min(2047, Math.round(x * 2047)));
export function write(d: Dab): string { const u = q11(d.u), v = q11(d.v); return [(d.zone << 2) | (u >> 9), (u >> 3) & 63, ((u & 7) << 3) | (v >> 8), (v >> 2) & 63, ((v & 3) << 4) | d.size, d.color].map((n) => ABC[n]).join(""); }
export function read(s: string): Dab[] { const out: Dab[] = []; for (let i = 0; i + DAB <= s.length; i += DAB) { const [a, b, c, d, e, f] = [...s.slice(i, i + DAB)].map((x) => AT.get(x) ?? 0), zone = a >> 2; if (zone < ZONES.length) out.push({ zone, u: (((a & 3) << 9) | (b << 3) | (c >> 3)) / 2047, v: (((c & 7) << 8) | (d << 2) | (e >> 4)) / 2047, size: e & 15, color: f }); } return out; }
/** Adds dabs. Filling a part makes everything that was on it before needless. Returns null when there is no more room. */
export function join(paint: string, more: Dab[]): string | null {
  let s = paint; for (const d of more) { if (d.size === FILL) { let keep = ""; for (let i = 0; i < s.length; i += DAB) if (AT.get(s[i])! >> 2 !== d.zone) keep += s.slice(i, i + DAB); s = keep; if (d.color === WIPE) continue; } s += write(d); } return s.length > DAB * DABS ? null : s;
}
/** The place on the field for a point of a part, in the measures of that part. The shader below does the same. */
export function place(zone: number, p: { x: number; y: number; z: number }): { u: number; v: number } {
  const f = FIELD[zone], u = Math.atan2(p.x, p.z) / (Math.PI * 2) + 0.5; if (zone) return { u, v: Math.max(0, Math.min(1, (p.y - f.lo) / (f.hi - f.lo))) };
  const y = p.y - f.lo; return { u, v: Math.asin(Math.max(-1, Math.min(1, y / Math.hypot(p.x, y, p.z)))) / Math.PI + 0.5 };
}

/** Draws the dabs, one after the other. Color times cover, so the soft edges stay clean. */
export function draw(px: Uint8Array, dabs: Dab[]) {
  for (const d of dabs) {
    const f = FIELD[d.zone], wipe = d.color === WIPE, c = new THREE.Color(PAINTS[d.color] ?? "#ffffff").getHex(THREE.SRGBColorSpace), rgb = [c >> 16, (c >> 8) & 255, c & 255];
    const dot = (x: number, y: number, a: number) => { if (a <= 0) return; const i = ((f.y + y) * W + f.x + (((x % f.w) + f.w) % f.w)) * 4, k = 1 - a; for (let j = 0; j < 3; j++) px[i + j] = Math.round(px[i + j] * k + (wipe ? 0 : rgb[j] * a)); px[i + 3] = Math.round(px[i + 3] * k + (wipe ? 0 : 255 * a)); };
    if (d.size === FILL) { for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) dot(x, y, 1); continue; }
    const r = SIZES[Math.min(d.size, SIZES.length - 1)], cx = d.u * f.w, cy = d.v * f.h;
    if (d.zone) { const rx = (r / (Math.PI * 2 * f.r)) * f.w, ry = (r / (f.hi - f.lo)) * f.h; for (let y = Math.max(0, Math.floor(cy - ry - 1)); y <= Math.min(f.h - 1, cy + ry + 1); y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) { const q = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry); dot(x, y, Math.min(1, (1 - q) * Math.min(rx, ry) + 0.5)); } continue; }
    const R = r / f.r, step = Math.PI / f.h, b0 = (d.v - 0.5) * Math.PI, rows = Math.ceil(R / step) + 1; // the head: real angles, so a spot is round at the crown too
    for (let y = Math.max(0, Math.floor(cy - rows)); y <= Math.min(f.h - 1, cy + rows); y++) { const b = ((y + 0.5) / f.h - 0.5) * Math.PI, c2 = Math.cos(b) * Math.cos(b0), s2 = Math.sin(b) * Math.sin(b0), need = (Math.cos(R + step) - s2) / Math.max(1e-6, c2), wide = need <= -1 ? f.w / 2 : need >= 1 ? 1 : Math.min(f.w / 2, (Math.acos(need) / (Math.PI * 2)) * f.w + 1); for (let x = Math.ceil(cx - wide); x < cx + wide; x++) { const a = ((x + 0.5 - cx) / f.w) * Math.PI * 2, ang = Math.acos(Math.max(-1, Math.min(1, s2 + c2 * Math.cos(a)))); dot(x, y, Math.min(1, (R - ang) / step + 0.5)); } }
  }
}

const CHUNK = `
  if(zn>.5&&nopaint<.01){int z=int(zn+.5)-1;vec4 F=field[z];vec2 span=reach[z];float u=atan(pp.x,pp.z)/6.2831853+.5,v=z==0?asin(clamp((pp.y-span.x)/length(vec3(pp.x,pp.y-span.x,pp.z)),-1.,1.))/3.14159265+.5:clamp((pp.y-span.x)/(span.y-span.x),0.,1.);
  vec2 t=F.xy+clamp(vec2(u,v)*F.zw,vec2(.5),F.zw-.5);vec4 P=texture2D(dabs,t/vec2(${W}.,${H}.));if(P.a>.004)diffuseColor.rgb=mix(diffuseColor.rgb,pow(P.rgb/P.a,vec3(2.2)),P.a);}`;
/** The surface of a person with paint on it: `base` plus the picture. Points with zone 0 (eyes, mouth, glasses) stay clean. */
export function painter(base: THREE.MeshStandardMaterial): { material: THREE.MeshStandardMaterial; show: (paint: string) => void; free: () => void } {
  const px = new Uint8Array(W * H * 4), t = new THREE.DataTexture(px, W, H, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; const m = base.clone(), before = base.onBeforeCompile; let now = "";
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r); s.uniforms.dabs = { value: t }; s.uniforms.field = { value: FIELD.map((f) => new THREE.Vector4(f.x, f.y, f.w, f.h)) }; s.uniforms.reach = { value: FIELD.map((f) => new THREE.Vector2(f.lo, f.hi)) };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float zone;varying float zn,nopaint;").replace("#include <begin_vertex>", "#include <begin_vertex>\nzn=zone;nopaint=zone<.5?1.:0.;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying float zn,nopaint;uniform sampler2D dabs;uniform vec4 field[${FIELD.length}];uniform vec2 reach[${FIELD.length}];`).replace("#include <color_fragment>", "#include <color_fragment>" + CHUNK);
  };
  m.customProgramCacheKey = () => base.customProgramCacheKey() + "/brush";
  return { material: m, show(paint) { if (paint === now) return; if (now && paint.startsWith(now)) draw(px, read(paint.slice(now.length))); else { px.fill(0); draw(px, read(paint)); } now = paint; t.needsUpdate = true; }, free() { t.dispose(); m.dispose(); } };
}
/** The same paint is drawn once for every picture and every figure that shows it */
const KEPT = new Map<string, THREE.MeshStandardMaterial>();
export function painted(base: THREE.MeshStandardMaterial, paint: string) { let m = KEPT.get(paint); if (!m) { const p = painter(base); p.show(paint); m = p.material; if (KEPT.size > 7) KEPT.delete(KEPT.keys().next().value!); } else KEPT.delete(paint); KEPT.set(paint, m); return m; }
