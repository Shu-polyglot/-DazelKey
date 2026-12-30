import * as THREE from "three";
import { geoEquirectangular, geoGraticule10, geoPath } from "d3-geo";
import { feature, mesh } from "topojson-client";
import landTopo from "world-atlas/land-50m.json";
import worldTopo from "world-atlas/countries-110m.json";
import { BOARD, toVec } from "../core/board.ts";

export const R = 10;
export const v3 = (lon: number, lat: number, r = R) => new THREE.Vector3(...toVec(lon, lat)).multiplyScalar(r);
/** 法線方向を上、北を奥にした向き */
export function stand(o: THREE.Object3D, n: THREE.Vector3, yaw = 0) {
  const north = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize(), east = new THREE.Vector3().crossVectors(north, n).normalize();
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, n, north.clone().negate())).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
}
export const seeded = (n: number) => () => { n = (n * 48271) % 2147483647; return n / 2147483647; };

const land = feature(landTopo as any, (landTopo as any).objects.land) as any;
const borders = mesh(worldTopo as any, (worldTopo as any).objects.countries, (a: any, b: any) => a !== b);
function canvas(w: number, h = w / 2) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d", { willReadFrequently: w <= 1024 })!; return { c, g, path: geoPath(geoEquirectangular().fitExtent([[0, 0], [w, h]], { type: "Sphere" }).precision(0.05), g) }; }

function landTexture(w: number) {
  const { c, g, path } = canvas(w), h = w / 2, u = w / 360, rnd = seeded(9);
  const X = (lon: number) => (lon + 180) * u, Y = (lat: number) => (90 - lat) * u;
  g.fillStyle = "#f3dfa6"; g.fillRect(0, 0, w, h); // 海岸の砂浜
  g.save(); g.beginPath(); path(land); g.clip();
  const gr = g.createLinearGradient(0, 0, 0, h);
  for (const [lat, col] of [[90, "#ffffff"], [73, "#f6fbff"], [66, "#cfe3cf"], [58, "#7fc275"], [45, "#74cc5c"], [32, "#9ad65a"], [18, "#84d052"], [0, "#46bb55"], [-16, "#74cc55"], [-32, "#a4d75c"], [-48, "#8fcb7a"], [-62, "#eef7fb"], [-90, "#ffffff"]] as [number, string][]) gr.addColorStop((90 - lat) / 180, col);
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  const blob = (lon: number, lat: number, rx: number, ry: number, col: string) => { g.save(); g.translate(X(lon), Y(lat)); g.scale(rx * u, ry * u); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(0.65, col + "e0"); q.addColorStop(1, col + "00"); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
  for (const b of [[-2, 23, 20, 10], [18, 23, 20, 10], [47, 24, 14, 11], [62, 33, 12, 8], [88, 41, 18, 6], [105, 43, 12, 4], [134, -25, 15, 9], [20, -24, 9, 7], [-112, 34, 9, 7], [-70, -24, 4, 9]] as const) blob(b[0], b[1], b[2], b[3], "#f2cf7c");
  for (const b of [[-42, 73, 26, 15], [86, 32, 13, 4]] as const) blob(b[0], b[1], b[2], b[3], "#f7fbff");
  for (let i = 0; i < 2600; i++) { const lat = Math.asin(rnd() * 1.7 - 0.85) * 57.3, r = (0.5 + rnd() * 1.6) * u; g.fillStyle = rnd() < 0.5 ? "rgba(255,255,255,.07)" : "rgba(20,110,60,.07)"; g.beginPath(); g.ellipse(rnd() * w, Y(lat), r / Math.cos(lat / 57.3), r, 0, 0, 7); g.fill(); }
  g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = u * 0.28; g.setLineDash([u * 0.9, u * 0.7]); g.beginPath(); path(borders); g.stroke(); g.restore();
  g.setLineDash([]); g.lineJoin = "round"; g.strokeStyle = "#fbeec4"; g.lineWidth = u * 0.7; g.beginPath(); path(land); g.stroke();
  return tex(c);
}
function seaTexture(w: number) {
  const { c, g, path } = canvas(w), u = w / 360, rnd = seeded(5);
  g.fillStyle = "#1597dd"; g.fillRect(0, 0, w, w / 2); g.lineJoin = "round";
  for (const [deg, col] of [[15, "rgba(40,178,236,.35)"], [10, "rgba(60,196,240,.4)"], [6, "rgba(96,214,240,.5)"], [3, "rgba(160,236,240,.7)"]] as [number, string][]) { g.strokeStyle = col; g.lineWidth = deg * u; g.beginPath(); path(land); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,.13)"; g.lineWidth = u * 0.12; g.beginPath(); path(geoGraticule10()); g.stroke();
  g.strokeStyle = "rgba(255,255,255,.5)"; g.lineWidth = u * 0.3; g.lineCap = "round";
  for (let i = 0; i < 420; i++) { const x = rnd() * w, lat = Math.asin(rnd() * 1.6 - 0.8) * 57.3, y = (90 - lat) * u, s = u * (0.8 + rnd() * 0.7), k = 1 / Math.cos(lat / 57.3); g.beginPath(); g.moveTo(x - 2 * s * k, y); g.quadraticCurveTo(x - s * k, y - s, x, y); g.quadraticCurveTo(x + s * k, y - s, x + 2 * s * k, y); g.stroke(); }
  return tex(c);
}
function tex(c: HTMLCanvasElement) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t; }

/* 陸か海か：ぼかした値を使って、角の丸い「おもちゃの陸地」にする */
const MW = 1024, MH = 512;
const mask = (() => {
  const { g, path } = canvas(MW); g.fillStyle = "#000"; g.fillRect(0, 0, MW, MH); g.fillStyle = "#fff"; g.beginPath(); path(land); g.fill();
  const d = g.getImageData(0, 0, MW, MH).data; let a = new Float32Array(MW * MH); for (let i = 0; i < a.length; i++) a[i] = d[i * 4] / 255;
  for (let k = 0; k < 2; k++) { const b = new Float32Array(a.length); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { let s = 0, n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const yy = y + j; if (yy < 0 || yy >= MH) continue; s += a[yy * MW + ((x + i + MW) % MW)]; n++; } b[y * MW + x] = s / n; } a = b; }
  return a;
})();
export function landAt(lon: number, lat: number) {
  const x = ((lon + 180) / 360) * MW - 0.5, y = Math.min(MH - 1.001, Math.max(0, ((90 - lat) / 180) * MH - 0.5)), x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, m = (i: number, j: number) => mask[Math.min(MH - 1, j) * MW + ((i + MW) % MW)];
  return (m(x0, y0) * (1 - fx) + m(x0 + 1, y0) * fx) * (1 - fy) + (m(x0, y0 + 1) * (1 - fx) + m(x0 + 1, y0 + 1) * fx) * fy;
}
export const groundAt = (lon: number, lat: number) => { const m = landAt(lon, lat), t = Math.min(1, Math.max(0, (m - 0.12) / 0.6)); return R - 0.16 + 0.34 * t * t * (3 - 2 * t); };

export class Globe {
  group = new THREE.Group();
  private clouds = new THREE.Group();
  constructor(lite: boolean) {
    const [a, b] = lite ? [400, 200] : [640, 320];
    const lg = new THREE.SphereGeometry(1, a, b), p = lg.attributes.position as THREE.BufferAttribute, uv = lg.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) { const r = groundAt(uv.getX(i) * 360 - 180, uv.getY(i) * 180 - 90); p.setXYZ(i, p.getX(i) * r, p.getY(i) * r, p.getZ(i) * r); }
    lg.computeVertexNormals();
    const landMesh = new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ map: landTexture(lite ? 2048 : 4096), roughness: 0.85 })); landMesh.receiveShadow = landMesh.castShadow = true;
    const sea = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 64), new THREE.MeshStandardMaterial({ map: seaTexture(lite ? 2048 : 4096), roughness: 0.32, metalness: 0.05 })); sea.receiveShadow = true;
    const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.09, 64, 48), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false,
      vertexShader: "varying vec3 n;varying vec3 v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
      fragmentShader: "varying vec3 n;varying vec3 v;void main(){float f=pow(clamp(-dot(n,v)*2.3,0.,1.),1.6);gl_FragColor=vec4(1.,1.,1.,f*.75);}" }));
    this.group.add(landMesh, sea, air, this.nature(lite), this.clouds); this.makeClouds(lite);
  }
  private nature(lite: boolean) {
    const g = new THREE.Group(), rnd = seeded(77), used = BOARD.map((s) => new THREE.Vector3(...toVec(s.lon, s.lat))), up = new THREE.Object3D();
    const free = (n: THREE.Vector3, deg: number) => used.every((u) => u.dot(n) < Math.cos(deg / 57.3));
    const scatter = (geo: THREE.BufferGeometry, mat: THREE.Material, spots: [number, number, number][]) => { const m = new THREE.InstancedMesh(geo, mat, spots.length); spots.forEach(([lon, lat, s], i) => { const n = v3(lon, lat, 1); up.position.copy(n).multiplyScalar(groundAt(lon, lat) - 0.02); stand(up, n, rnd() * 6); up.scale.setScalar(s); up.updateMatrix(); m.setMatrixAt(i, up.matrix); }); m.castShadow = m.receiveShadow = true; g.add(m); };
    const paint = (geo: THREE.BufferGeometry, f: (y: number) => string) => { const p = geo.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color(); for (let i = 0; i < p.count; i++) { k.set(f(p.getY(i))); c.set([k.r, k.g, k.b], i * 3); } geo.setAttribute("color", new THREE.BufferAttribute(c, 3)); return geo; };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, flatShading: true });
    const peak = paint(new THREE.ConeGeometry(0.42, 0.75, 6, 4).translate(0, 0.36, 0).toNonIndexed() as THREE.BufferGeometry, (y) => (y > 0.4 ? "#ffffff" : y > 0.2 ? "#b59a82" : "#93a968"));
    const tree = paint(new THREE.ConeGeometry(0.13, 0.36, 7, 1).translate(0, 0.24, 0).toNonIndexed() as THREE.BufferGeometry, () => "#2f9e54"), round = paint(new THREE.IcosahedronGeometry(0.13, 1).translate(0, 0.19, 0), (y) => (y < 0.12 ? "#2f9a4a" : "#43b758"));
    const peaks: [number, number, number][] = [];
    for (const [x0, y0, x1, y1, n] of [[72, 36, 98, 29, 13], [-74, 4, -71, -44, 12], [-124, 58, -106, 34, 11], [6, 46, 14, 47, 3], [60, 66, 58, 50, 5], [42, 43, 48, 41, 3], [36, 10, 38, -8, 3], [140, 66, 130, 58, 5], [-8, 33, 5, 35, 3], [90, 50, 102, 52, 4]]) for (let i = 0; i < n; i++) { const t = (i + rnd() * 0.6) / n, lon = x0 + (x1 - x0) * t + rnd() * 3 - 1.5, lat = y0 + (y1 - y0) * t + rnd() * 3 - 1.5; if (landAt(lon, lat) > 0.7 && free(v3(lon, lat, 1), 4.6)) peaks.push([lon, lat, 0.75 + rnd() * 0.75]); }
    scatter(peak, mat, peaks);
    const pine: [number, number, number][] = [], leaf: [number, number, number][] = [], max = lite ? 420 : 800;
    for (let i = 0; i < 14000 && pine.length + leaf.length < max; i++) {
      const lon = rnd() * 360 - 180, lat = Math.asin(rnd() * 1.7 - 0.8) * 57.3, dry = [[8, 23, 34, 10], [50, 26, 20, 12], [95, 42, 24, 6], [134, -25, 15, 9], [20, -24, 9, 7], [-112, 34, 8, 7], [86, 32, 13, 4], [-42, 73, 30, 16]].some(([x, y, a, b]) => ((lon - x) / a) ** 2 + ((lat - y) / b) ** 2 < 1);
      if (dry || lat > 67 || landAt(lon, lat) < 0.85 || !free(v3(lon, lat, 1), 4.2)) continue; (lat > 48 ? pine : leaf).push([lon, lat, 0.7 + rnd() * 0.7]);
    }
    scatter(tree, mat, pine); scatter(round, mat, leaf); return g;
  }
  private makeClouds(lite: boolean) {
    const rnd = seeded(31), geo = new THREE.IcosahedronGeometry(1, 2), mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, transparent: true, opacity: 0.93 }), n = lite ? 13 : 20, m = new THREE.InstancedMesh(geo, mat, n * 4), o = new THREE.Object3D(); let k = 0;
    for (let i = 0; i < n; i++) { const lon = rnd() * 360 - 180, lat = (rnd() < 0.5 ? 1 : -1) * (44 + rnd() * 34), s = 0.24 + rnd() * 0.2; for (let j = 0; j < 4; j++) { const nn = v3(lon + ((j - 1.5) * s * 7.5) / Math.cos(lat / 57.3), lat + (rnd() - 0.5) * 2, 1); o.position.copy(nn).multiplyScalar(R + 2.0); stand(o, nn); const q = s * [0.7, 1.1, 0.95, 0.6][j]; o.scale.set(q * 1.25, q * 0.72, q); o.updateMatrix(); m.setMatrixAt(k++, o.matrix); } }
    this.clouds.add(m);
  }
  update(dt: number) { this.clouds.rotation.y += dt * 0.012; }
}
