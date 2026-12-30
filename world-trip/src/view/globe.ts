import * as THREE from "three";
import { geoEquirectangular, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import landTopo from "world-atlas/land-110m.json";
import { BOARD, CITIES, toVec, TRACK } from "../core/board.ts";

/** A small planet: the toys on it are huge compared to the continents */
export const R = 5;
export const v3 = (lon: number, lat: number, r = R) => new THREE.Vector3(...toVec(lon, lat)).multiplyScalar(r);
/** Up = surface normal, back = north */
export function stand(o: THREE.Object3D, n: THREE.Vector3, yaw = 0) {
  const north = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize(), east = new THREE.Vector3().crossVectors(north, n).normalize();
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, n, north.clone().negate())).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
}
export const seeded = (n: number) => () => { n = (n * 48271) % 2147483647; return n / 2147483647; };

const land = feature(landTopo as any, (landTopo as any).objects.land) as any;
function canvas(w: number) { const c = document.createElement("canvas"), h = w / 2; c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: w <= 1024 })!; return { c, g, h, path: geoPath(geoEquirectangular().fitExtent([[0, 0], [w, h]], { type: "Sphere" }).precision(0.05), g) }; }
function tex(c: HTMLCanvasElement) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t; }

/* Land or sea, blurred, so the continents become soft rounded slabs */
const MW = 1024, MH = 512;
const mask = (() => {
  const { g, path } = canvas(MW); g.fillStyle = "#000"; g.fillRect(0, 0, MW, MH); g.fillStyle = "#fff"; g.beginPath(); path(land); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 7; g.lineJoin = "round"; g.stroke();
  const d = g.getImageData(0, 0, MW, MH).data; let a = new Float32Array(MW * MH); for (let i = 0; i < a.length; i++) a[i] = d[i * 4] / 255;
  const blur = (dx: number, dy: number) => { const b = new Float32Array(a.length), r = 4; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { let s = 0; for (let i = -r; i <= r; i++) s += a[Math.min(MH - 1, Math.max(0, y + i * dy)) * MW + ((x + i * dx + MW) % MW)]; b[y * MW + x] = s / (2 * r + 1); } a = b; };
  blur(1, 0); blur(0, 1); blur(1, 0); blur(0, 1); return a;
})();
export function landAt(lon: number, lat: number) {
  const x = ((lon + 180) / 360) * MW - 0.5, y = Math.min(MH - 1.001, Math.max(0, ((90 - lat) / 180) * MH - 0.5)), x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, m = (i: number, j: number) => mask[Math.min(MH - 1, j) * MW + ((i + MW) % MW)];
  return (m(x0, y0) * (1 - fx) + m(x0 + 1, y0) * fx) * (1 - fy) + (m(x0, y0 + 1) * (1 - fx) + m(x0 + 1, y0 + 1) * fx) * fy;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const groundAt = (lon: number, lat: number) => R - 0.1 + 0.24 * smooth(0.36, 0.62, landAt(lon, lat));

/** Colours are painted from the same mask, so the beach always follows the edge of the slab */
function surface(w: number) {
  const c = document.createElement("canvas"), h = w / 2; c.width = w; c.height = h; const g = c.getContext("2d")!, im = g.createImageData(w, h), rnd = seeded(3);
  const col = (x: string) => new THREE.Color(x).convertLinearToSRGB().toArray().map((v) => v * 255), sand = col("#f7dfa0"), wet = col("#e9c987"), snow = col("#fbfdff"), grassA = col("#7ccf5f"), grassB = col("#57bd62"), dry = col("#f0c877"), mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
  const deserts = [[12, 22, 30, 10], [48, 25, 16, 10], [96, 42, 20, 6], [132, -25, 13, 8], [20, -24, 8, 7], [-112, 34, 8, 7]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const lon = (x / w) * 360 - 180, lat = 90 - (y / h) * 180, m = landAt(lon, lat), cold = smooth(62, 72, Math.abs(lat)), stripe = Math.sin(lat * 0.55 + Math.sin(lon * 0.07) * 1.6) > 0 ? 1 : 0;
    let k = mix(grassA, grassB, stripe * 0.55); let d = 0; for (const [a, b, p, q] of deserts) d = Math.max(d, 1 - smooth(0.6, 1, ((lon - a) / p) ** 2 + ((lat - b) / q) ** 2)); k = mix(k, dry, d); k = mix(k, snow, cold);
    k = mix(mix(wet, sand, smooth(0.44, 0.52, m)), k, smooth(0.575, 0.6, m)); const n = (rnd() - 0.5) * 5, i = (y * w + x) * 4; im.data[i] = k[0] + n; im.data[i + 1] = k[1] + n; im.data[i + 2] = k[2] + n; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); return tex(c);
}
function seaTexture(w: number) {
  const c = document.createElement("canvas"), h = w / 2; c.width = w; c.height = h; const g = c.getContext("2d")!, im = g.createImageData(w, h), rnd = seeded(5), u = w / 360, steps: [number, number[]][] = [[0.34, [142, 231, 226]], [0.2, [84, 205, 222]], [0.08, [52, 180, 217]], [-1, [33, 156, 208]]];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const m = landAt((x / w) * 360 - 180, 90 - (y / h) * 180), k = steps.find(([t]) => m > t)![1], i = (y * w + x) * 4; im.data[i] = k[0]; im.data[i + 1] = k[1]; im.data[i + 2] = k[2]; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = u * 0.55; g.lineCap = "round";
  for (let i = 0; i < 260; i++) { const lon = rnd() * 360 - 180, lat = Math.asin(rnd() * 1.6 - 0.8) * 57.3; if (landAt(lon, lat) > 0.05) continue; const x = (lon + 180) * u, y = (90 - lat) * u, s = u * 1.7, k = 1 / Math.cos(lat / 57.3); g.beginPath(); g.moveTo(x - 2 * s * k, y); g.quadraticCurveTo(x - s * k, y - s, x, y); g.quadraticCurveTo(x + s * k, y - s, x + 2 * s * k, y); g.stroke(); }
  return tex(c);
}

export class Globe {
  group = new THREE.Group(); private clouds = new THREE.Group();
  constructor(lite: boolean) {
    const [a, b] = lite ? [288, 144] : [420, 210], lg = new THREE.SphereGeometry(1, a, b), p = lg.attributes.position as THREE.BufferAttribute, uv = lg.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const r = groundAt(uv.getX(i) * 360 - 180, uv.getY(i) * 180 - 90); p.setXYZ(i, p.getX(i) * r, p.getY(i) * r, p.getZ(i) * r); }
    lg.computeVertexNormals();
    const ground = new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ map: surface(1024), roughness: 0.9 })); ground.receiveShadow = true;
    const sea = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64), new THREE.MeshStandardMaterial({ map: seaTexture(1024), roughness: 0.3, metalness: 0.02 })); sea.receiveShadow = true;
    const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.13, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false,
      vertexShader: "varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
      fragmentShader: "varying vec3 n;varying vec3 v;void main(){float f=pow(clamp(-dot(n,v)*1.9,0.,1.),1.8);gl_FragColor=vec4(1.,1.,1.,f*.8);}" }));
    this.group.add(ground, sea, air, this.nature(lite), this.clouds); this.makeClouds();
  }
  private nature(lite: boolean) {
    const g = new THREE.Group(), rnd = seeded(77), o = new THREE.Object3D(), path = TRACK.flat().map((p) => new THREE.Vector3(...p)), marks = Object.values(CITIES).map((c) => v3(c.lon, c.lat, 1)), home = v3(BOARD[0].lon, BOARD[0].lat, 1), placed: THREE.Vector3[] = [], cos = (d: number) => Math.cos(d / 57.3);
    const free = (n: THREE.Vector3, d: number) => path.every((u) => u.dot(n) < cos(8.5 + d)) && marks.every((u) => u.dot(n) < cos(14 + d)) && home.dot(n) < cos(16) && placed.every((u) => u.dot(n) < cos(3.2 + d));
    const scatter = (geo: THREE.BufferGeometry, mat: THREE.Material, spots: [number, number, number][]) => { const m = new THREE.InstancedMesh(geo, mat, spots.length); spots.forEach(([lon, lat, s], i) => { const n = v3(lon, lat, 1); o.position.copy(n).multiplyScalar(groundAt(lon, lat) - 0.02); stand(o, n, rnd() * 6); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; g.add(m); };
    const paint = (geo: THREE.BufferGeometry, f: (y: number) => string) => { const p = geo.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color(); for (let i = 0; i < p.count; i++) { k.set(f(p.getY(i))); c.set([k.r, k.g, k.b], i * 3); } geo.setAttribute("color", new THREE.BufferAttribute(c, 3)); return geo; };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true });
    const peak = paint(new THREE.ConeGeometry(0.42, 0.75, 6, 4).translate(0, 0.36, 0).toNonIndexed() as THREE.BufferGeometry, (y) => (y > 0.4 ? "#ffffff" : y > 0.2 ? "#b59a82" : "#93a968")), tree = paint(new THREE.ConeGeometry(0.17, 0.46, 7, 1).translate(0, 0.28, 0).toNonIndexed() as THREE.BufferGeometry, () => "#2f9e64"), round = paint(new THREE.IcosahedronGeometry(0.18, 1).translate(0, 0.24, 0), (y) => (y < 0.16 ? "#3a9c4c" : "#4dbb5a"));
    const pines: [number, number, number][] = [], leaf: [number, number, number][] = [], peaks: [number, number, number][] = [], max = lite ? 90 : 130;
    for (const [x0, y0, x1, y1, n] of [[70, 38, 100, 34, 4], [-118, 58, -110, 38, 4], [60, 64, 62, 50, 3], [-68, -36, -70, -46, 2], [110, 62, 128, 64, 3]]) for (let i = 0; i < n; i++) { const t = i / Math.max(1, n - 1), lon = x0 + (x1 - x0) * t, lat = y0 + (y1 - y0) * t, q = v3(lon, lat, 1); if (landAt(lon, lat) > 0.6 && free(q, 2)) { peaks.push([lon, lat, 0.7 + rnd() * 0.35]); placed.push(q); } }
    for (let i = 0; i < 9000 && pines.length + leaf.length < max; i++) { const lon = rnd() * 360 - 180, lat = Math.asin(rnd() * 1.8 - 0.85) * 57.3; if (lat > 74 || landAt(lon, lat) < 0.68 || (lat > 12 && lat < 32 && lon > -18 && lon < 62)) continue; const n = v3(lon, lat, 1); if (!free(n, 0)) continue; placed.push(n); (lat > 44 ? pines : leaf).push([lon, lat, 0.75 + rnd() * 0.6]); }
    scatter(peak, mat, peaks); scatter(tree, mat, pines); scatter(round, mat, leaf); return g;
  }
  private makeClouds() {
    const rnd = seeded(31), n = 9, m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1 }), n * 4), o = new THREE.Object3D(); let k = 0;
    for (let i = 0; i < n; i++) { const lon = i * 40 + rnd() * 20, lat = i % 2 ? 72 + rnd() * 6 : -66 - rnd() * 10, s = 0.2 + rnd() * 0.12; for (let j = 0; j < 4; j++) { const q = v3(lon + ((j - 1.5) * s * 13) / Math.cos(lat / 57.3), lat, 1), e = s * [0.7, 1.1, 0.95, 0.6][j]; o.position.copy(q).multiplyScalar(R + 1.35); stand(o, q); o.scale.set(e * 1.25, e * 0.75, e); o.updateMatrix(); m.setMatrixAt(k++, o.matrix); } }
    this.clouds.add(m);
  }
  update(dt: number) { this.clouds.rotation.y += dt * 0.015; }
}
