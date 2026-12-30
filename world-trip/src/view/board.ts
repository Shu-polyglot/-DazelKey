import * as THREE from "three";
import { BOARD } from "../core/board.ts";
import type { Space } from "../core/types.ts";
import { groundAt, R, stand, v3 } from "./globe.ts";
import { landmark } from "./landmarks.ts";

const COL = { plus: "#2a86ff", minus: "#ff4b46", event: "#a94df0", gift: "#ff9d1c", city: "#ffffff" } as const, FONT = '"M PLUS Rounded 1c",sans-serif';
export const spaceN = (id: number) => v3(BOARD[id].lon, BOARD[id].lat, 1);
export const spaceH = (id: number) => Math.max(R + 0.03, groundAt(BOARD[id].lon, BOARD[id].lat)) + 0.13;
export const spaceAt = (id: number) => spaceN(id).multiplyScalar(spaceH(id));
/** 名所を置く向き（マスから見た東・北の度数）。道と重ならない側へ */
const SIDE: Record<string, [number, number]> = { tokyo: [3.6, 3.2], honolulu: [0.5, 5], sanfrancisco: [-3.6, 3.8], newyork: [4.6, -1], mexico: [-5, 1.6], lima: [-4.4, 2.6], rio: [0.4, 5], capetown: [4.8, -1.2], nairobi: [5, 0], cairo: [-4.8, -2.6], reykjavik: [-3.4, 3.8], london: [-5, 0], paris: [-5, -1], rome: [4.8, 1.4], moscow: [0.6, 4.8], ulaanbaatar: [0.8, 4.8], beijing: [-4.6, -3], dubai: [-0.6, -5], delhi: [-3, 4.2], bangkok: [-4.8, -0.6], hongkong: [4.6, -2.6], seoul: [-1.2, 4.8], singapore: [-4.8, -1.2], sydney: [-4.8, 1] };

function face(s: Space) {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.fillRect(0, 0, 128, 128); g.translate(64, 64);
  g.fillStyle = s.city ? "#ffc21a" : COL[s.kind]; g.beginPath(); g.arc(0, 0, 53, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = "#fff"; g.lineWidth = 13; g.lineCap = g.lineJoin = "round"; const L = (...p: number[]) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  if (s.city) { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 15 : 33, a = (i * Math.PI) / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.lineWidth = 8; g.fill(); g.stroke(); }
  else if (s.kind === "plus") { L(-24, 0, 24, 0); L(0, -24, 0, 24); } else if (s.kind === "minus") L(-24, 0, 24, 0);
  else if (s.kind === "event") { L(0, -28, 0, 8); g.beginPath(); g.arc(0, 28, 8, 0, 7); g.fill(); }
  else { g.lineWidth = 9; g.strokeRect(-23, -8, 46, 32); L(-28, -10, 28, -10); L(0, -8, 0, 24); g.beginPath(); g.ellipse(-10, -20, 10, 7, 0.5, 0, 7); g.ellipse(10, -20, 10, 7, -0.5, 0, 7); g.lineWidth = 6; g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function label(name: string) {
  const c = document.createElement("canvas"), g = c.getContext("2d")!; g.font = `800 44px ${FONT}`; const w = Math.ceil(g.measureText(name).width) + 52; c.width = w; c.height = 72; g.font = `800 44px ${FONT}`; g.fillStyle = "#17324d"; g.beginPath(); g.roundRect(0, 0, w, 72, 36); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(name, w / 2, 38);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, toneMapped: false })); s.scale.set((w / 72) * 0.42, 0.42, 1); return s;
}

export class BoardView {
  group = new THREE.Group(); marks: Record<number, THREE.Object3D> = {}; labels = new THREE.Group(); private beacon = new THREE.Group(); private flag!: THREE.Object3D; private arrows: THREE.Mesh[] = []; private t = 0; private hot = new Map<number, THREE.Mesh>();
  constructor() {
    const disc = new THREE.CylinderGeometry(0.4, 0.45, 0.14, 32), big = new THREE.CylinderGeometry(0.52, 0.58, 0.15, 36), side: Record<string, THREE.Material> = {}, tops: Record<string, THREE.Material> = {};
    for (const s of BOARD) {
      const k = s.city ? "city" : s.kind; tops[k] ??= new THREE.MeshStandardMaterial({ map: face(s), roughness: 0.45 }); side[k] ??= new THREE.MeshStandardMaterial({ color: s.city ? "#f09c00" : COL[s.kind], roughness: 0.5 });
      const m = new THREE.Mesh(s.city ? big : disc, [side[k], tops[k], side[k]]), n = spaceN(s.id); m.position.copy(n).multiplyScalar(spaceH(s.id) - 0.07); stand(m, n, Math.PI / 2); m.castShadow = m.receiveShadow = true; this.group.add(m); this.hot.set(s.id, m);
      if (s.city) { const [e, no] = SIDE[s.city.key], lon = s.lon + e / Math.cos(s.lat / 57.3), lat = s.lat + no, q = v3(lon, lat, 1), g = new THREE.Group(), base = Math.max(R + 0.02, groundAt(lon, lat)); g.position.copy(q).multiplyScalar(base); stand(g, q); const isle = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.8, 0.09, 28), new THREE.MeshStandardMaterial({ color: "#a5dd6c", roughness: 0.9 })); isle.position.y = 0.02; isle.receiveShadow = true; const lm = landmark(s.city.key); lm.position.y = 0.06; lm.scale.setScalar(0.92); const lb = label(s.city.name); lb.position.copy(n.clone().multiplyScalar(spaceH(s.id) + 0.28)).addScaledVector(new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize(), -0.78); g.add(isle, lm); this.group.add(g); this.labels.add(lb); this.marks[s.id] = g; }
    }
    this.route(); this.makeBeacon(); this.group.add(this.beacon, this.labels);
  }
  private route() {
    const pts: THREE.Vector3[] = []; for (const s of BOARD) for (const n of s.next) { const a = spaceN(s.id), b = spaceN(n), w = a.angleTo(b), k = Math.round((w * R) / 0.34); for (let i = 1; i < k; i++) { const p = a.clone().multiplyScalar(Math.sin((1 - i / k) * w)).addScaledVector(b, Math.sin((i / k) * w)).normalize(); if (p.angleTo(a) * R > 0.62 && p.angleTo(b) * R > 0.62) pts.push(p); } }
    const m = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.085, 0.05, 10), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.5 }), pts.length), o = new THREE.Object3D(); pts.forEach((p, i) => { const lat = Math.asin(p.y) * 57.2958, lon = Math.atan2(p.z, -p.x) * 57.2958 - 180; o.position.copy(p).multiplyScalar(Math.max(R + 0.02, groundAt(lon < -180 ? lon + 360 : lon, lat)) + 0.02); stand(o, p); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.receiveShadow = true; this.group.add(m);
  }
  private makeBeacon() {
    const c = document.createElement("canvas"); c.width = 4; c.height = 128; const g = c.getContext("2d")!, q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, "rgba(255,226,90,0)"); q.addColorStop(1, "rgba(255,214,40,.85)"); g.fillStyle = q; g.fillRect(0, 0, 4, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 4.2, 32, 1, true).translate(0, 2.1, 0), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })), f = new THREE.Group(), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 8).translate(0, 0.55, 0), new THREE.MeshStandardMaterial({ color: "#fff" })), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.62, 0.2); sh.lineTo(0, 0.42); const cl = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: "#ff3d6e", roughness: 0.5 })); cl.position.set(0.02, 0.66, -0.02); f.add(pole, cl); f.position.set(-0.36, 0, 0); this.flag = f; this.beacon.add(beam, f);
  }
  setDest(id: number) { const n = spaceN(id); this.beacon.position.copy(n).multiplyScalar(spaceH(id)); stand(this.beacon, n); }
  /** 分かれ道の矢印 */
  showArrows(from: number, to: number[]) {
    this.hideArrows(); const sh = new THREE.Shape(); [[0, 0.62], [0.42, 0.12], [0.18, 0.12], [0.18, -0.4], [-0.18, -0.4], [-0.18, 0.12], [-0.42, 0.12]].forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    to.forEach((id, i) => { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelSize: 0.04, bevelThickness: 0.03, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: ["#ff3d6e", "#19b86b", "#2a86ff"][i], roughness: 0.4, emissive: ["#ff3d6e", "#19b86b", "#2a86ff"][i], emissiveIntensity: 0.25 })); const a = spaceN(from), b = spaceN(id), dir = b.clone().addScaledVector(a, -a.dot(b)).normalize(), x = new THREE.Vector3().crossVectors(dir, a).normalize(); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, dir, a)); m.userData = { a, dir }; m.castShadow = true; this.arrows.push(m); this.group.add(m); });
  }
  hideArrows() { for (const a of this.arrows) { this.group.remove(a); a.geometry.dispose(); } this.arrows = []; }
  bump(id: number, k: number) { const m = this.hot.get(id)!; m.position.copy(spaceN(id)).multiplyScalar(spaceH(id) - 0.07 - k * 0.09); }
  update(dt: number) { this.t += dt; this.flag.position.y = Math.abs(Math.sin(this.t * 2.6)) * 0.22; this.beacon.rotation.z += 0; for (const m of this.arrows) { const u = m.userData as { a: THREE.Vector3; dir: THREE.Vector3 }; m.position.copy(u.a).multiplyScalar(R + 0.55).addScaledVector(u.dir, 1.25 + Math.sin(this.t * 5) * 0.14); } }
}
