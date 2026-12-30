import * as THREE from "three";
import { geoEquirectangular, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import landTopo from "world-atlas/land-110m.json";
import { PATHS, TALL } from "../core/board.ts";
import { PLACES } from "../core/world.ts";
import { SITES, U, WIDE } from "./site.ts";


export { U, WIDE };
export const spot = (lon: number, lat: number, y = 0) => new THREE.Vector3(lon * U, y, -lat * TALL * U);
export const lonlat = (x: number, z: number): [number, number] => [x / U, -z / U / TALL];
export const seeded = (n: number) => () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* Land or sea, blurred, so the continents become soft rounded slabs */
const MW = 1440, MH = 720, land = feature(landTopo as any, (landTopo as any).objects.land) as any;
const mask = (() => {
  const c = document.createElement("canvas"); c.width = MW; c.height = MH; const g = c.getContext("2d", { willReadFrequently: true })!, path = geoPath(geoEquirectangular().fitExtent([[0, 0], [MW, MH]], { type: "Sphere" }).precision(0.05), g);
  g.fillStyle = "#000"; g.fillRect(0, 0, MW, MH); g.fillStyle = g.strokeStyle = "#fff"; g.beginPath(); path(land); g.fill(); g.lineWidth = 7; g.lineJoin = "round"; g.stroke();
  // every place stands on solid ground, even the ones on tiny islands
  for (const p of PLACES) { const x = ((p.lon + 180) / 360) * MW, y = ((90 - p.lat) / 180) * MH; g.beginPath(); g.ellipse(x, y, p.kind === "start" ? 40 : 28, p.kind === "start" ? 34 : 24, 0, 0, 7); g.fill(); }
  for (const [x, z] of SITES) { const [lon, lat] = lonlat(x, z); g.beginPath(); g.ellipse(((lon + 180) / 360) * MW, ((90 - lat) / 180) * MH, 30, 26, 0, 0, 7); g.fill(); }
  g.fillStyle = "#000"; g.fillRect(0, MH * 0.835, MW, MH); g.fillRect(0, 0, MW, MH * 0.03); g.fillRect(0, 0, 12, MH); g.fillRect(MW - 12, 0, 12, MH);
  const d = g.getImageData(0, 0, MW, MH).data; let a = new Float32Array(MW * MH); for (let i = 0; i < a.length; i++) a[i] = d[i * 4] / 255;
  const blur = (dx: number, dy: number) => { const b = new Float32Array(a.length), r = 4; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { let s = 0; for (let i = -r; i <= r; i++) { const X = Math.min(MW - 1, Math.max(0, x + i * dx)), Y = Math.min(MH - 1, Math.max(0, y + i * dy)); s += a[Y * MW + X]; } b[y * MW + x] = s / (2 * r + 1); } a = b; };
  blur(1, 0); blur(0, 1); blur(1, 0); blur(0, 1); return a;
})();
export function landAt(lon: number, lat: number) {
  if (lon < -180 || lon > 180 || lat < -90 || lat > 90) return 0; const x = Math.min(MW - 1.001, Math.max(0, ((lon + 180) / 360) * MW - 0.5)), y = Math.min(MH - 1.001, Math.max(0, ((90 - lat) / 180) * MH - 0.5)), i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, m = (a: number, b: number) => mask[Math.min(MH - 1, b) * MW + Math.min(MW - 1, a)];
  return (m(i, j) * (1 - u) + m(i + 1, j) * u) * (1 - v) + (m(i, j + 1) * (1 - u) + m(i + 1, j + 1) * u) * v;
}
/** Mountain ranges: lon, lat, width, depth, height. Add a line to raise more land. */
export const RANGES: [number, number, number, number, number][] = [[80, 44, 13, 5, 1.5], [96, 36, 8, 5, 1.6], [-113, 44, 5, 8, 1.5], [-126, 62, 7, 5, 1.2], [-70, -24, 4, 9, 1.4], [62, 66, 4, 7, 1.1], [16, 46, 6, 3, 0.9], [130, 62, 10, 6, 1.2], [38, 8, 6, 6, 0.9], [134, -24, 8, 5, 0.7], [6, 26, 8, 4, 0.8], [-46, 74, 14, 5, 1.6], [26, -20, 7, 5, 0.7], [18, 64, 5, 6, 1.1], [-94, 62, 10, 5, 0.6], [-56, -6, 7, 5, 0.5], [110, 30, 6, 3, 0.8]];
const PLACE_XY = [...PLACES.map((p) => [p.lon, p.lat, p.kind === "start" ? 13 : 9]), ...SITES.map(([x, z]) => [...lonlat(x, z), 9])];
/** Height of the ground. The sea is at 0. */
export function groundAt(lon: number, lat: number) {
  const k = smooth(0.4, 0.62, landAt(lon, lat)); if (!k) return -0.25; let h = 0;
  for (const [a, b, w, d, t] of RANGES) { const q = ((lon - a) / w) ** 2 + ((lat - b) / d) ** 2; if (q < 4) h += t * Math.exp(-q * 1.4) * (0.75 + 0.25 * Math.sin(lon * 1.1 + lat * 0.7) * Math.cos(lat * 1.3 - lon * 0.4)); }
  if (h) for (const [a, b, r] of PLACE_XY) { const q = Math.hypot(lon - a, (lat - b) * TALL); if (q < r) h *= smooth(r * 0.55, r, q); }
  return -0.25 + 0.55 * k + h * k;
}
export const DESERTS: [number, number, number, number][] = [[14, 23, 32, 9], [50, 24, 15, 11], [100, 43, 18, 6], [130, -26, 17, 9], [19, -25, 9, 8], [-112, 33, 9, 8], [-70, -22, 4, 9]];

/** Crisp coastlines at any zoom: the colours are worked out per pixel from the soft land mask */
export class Land {
  group = new THREE.Group(); private time = { value: 0 }; private parts: { m: THREE.Mesh; x: number; z: number; r: number }[] = [];
  constructor(lite: boolean) {
    const px = new Uint8Array(MW * MH * 4); for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const i = ((MH - 1 - y) * MW + x) * 4, lon = (x / MW) * 360 - 180, lat = 90 - (y / MH) * 180, m = mask[y * MW + x]; px[i] = m * 255; if (m > 0.3) { let d = 0; for (const [a, b, p, q] of DESERTS) d = Math.max(d, 1 - smooth(0.4, 1.1, ((lon - a) / p) ** 2 + ((lat - b) / q) ** 2)); px[i + 1] = d * 255; px[i + 2] = smooth(60, 71, lat + Math.sin(lon * 0.35) * 1.5) * 255; } px[i + 3] = 255; }
    const map = new THREE.DataTexture(px, MW, MH); map.magFilter = map.minFilter = THREE.LinearFilter; map.needsUpdate = true;
    const [nx, nz] = lite ? [384, 180] : [560, 270], Z = 90 * TALL * U, geo = new THREE.PlaneGeometry(WIDE, Z * 2, nx, nz).rotateX(-Math.PI / 2), P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, groundAt(...lonlat(P.getX(i), P.getZ(i)))); geo.computeVertexNormals();
    const head = "uniform sampler2D info;uniform float time;varying vec3 wp;\n", vert = (s: { vertexShader: string }) => { s.vertexShader = "varying vec3 wp;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;"); }, uv = `vec2 q=vec2(wp.x/${WIDE.toFixed(1)}+.5,.5-wp.z/${(Z * 2).toFixed(3)});`;
    const ground = new THREE.MeshStandardMaterial({ roughness: 0.92 }); ground.onBeforeCompile = (s) => { s.uniforms.info = { value: map }; s.uniforms.time = this.time; vert(s); s.fragmentShader = head + s.fragmentShader.replace("#include <color_fragment>", `${uv} vec3 k=texture2D(info,q).rgb; float y=wp.y;
      float n=sin(wp.x*2.3+sin(wp.z*1.7))*sin(wp.z*2.1+sin(wp.x*1.3)); float n2=sin(wp.x*7.+sin(wp.z*5.))*sin(wp.z*6.+sin(wp.x*8.));
      vec3 g=mix(vec3(.20,.56,.20),vec3(.33,.68,.23),smoothstep(-.25,.25,n)); g=mix(g,g*1.09,smoothstep(.2,.3,n2)); g=mix(g,vec3(.90,.62,.27)*(1.+.07*smoothstep(-.1,.1,sin(wp.x*3.+wp.z*5.+n*2.))),smoothstep(.35,.65,k.g+n*.08));
      g=mix(g,vec3(.52,.38,.28),smoothstep(.62,.95,y+n2*.06)); g=mix(g,vec3(.95,.97,1.),max(smoothstep(1.12,1.32,y+n2*.08),smoothstep(.4,.6,k.b+n*.06)));
      vec3 sand=mix(vec3(.82,.62,.34),vec3(.95,.80,.48),smoothstep(.52,.56,k.r)); diffuseColor.rgb=mix(sand,g,smoothstep(.605,.625,k.r+n2*.006));`); };
    const CX = 12, CZ = 6, ix = geo.index!, w = nx / CX, d = nz / CZ, g = new THREE.Group(), cut = (a: THREE.BufferAttribute, v: number[]) => { const o = new Float32Array(v.length * 3); v.forEach((k, i) => o.set([a.getX(k), a.getY(k), a.getZ(k)], i * 3)); return new THREE.BufferAttribute(o, 3); };
    for (let cz = 0; cz < CZ; cz++) for (let cx = 0; cx < CX; cx++) { // squares of land, so only the visible ones are drawn
      const ids: number[] = [], idx: number[] = [], seen = new Map<number, number>(); let top = -1; for (let z = Math.round(cz * d); z < Math.round((cz + 1) * d); z++) for (let x = Math.round(cx * w); x < Math.round((cx + 1) * w); x++) { const at = (z * nx + x) * 6, tri = [0, 1, 2, 3, 4, 5].map((k) => ix.getX(at + k)); if (tri.every((k) => P.getY(k) < -0.2)) continue; for (const k of tri) { let q = seen.get(k); if (q === undefined) { q = ids.length; seen.set(k, q); ids.push(k); } idx.push(q); top = Math.max(top, P.getY(k)); } } if (!idx.length) continue;
      const q = new THREE.BufferGeometry(); q.setAttribute("position", cut(P as THREE.BufferAttribute, ids)); q.setAttribute("normal", cut(geo.attributes.normal as THREE.BufferAttribute, ids)); q.setIndex(idx); const m = new THREE.Mesh(q, ground); m.receiveShadow = true; m.castShadow = top > 0.6; m.frustumCulled = false; g.add(m); this.parts.push({ m, x: ((cx + 0.5) / CX - 0.5) * WIDE, z: ((cz + 0.5) / CZ - 0.5) * Z * 2, r: Math.hypot(WIDE / CX, (Z * 2) / CZ) / 2 });
    }
    const sea = new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0.05 }); sea.onBeforeCompile = (s) => { s.uniforms.info = { value: map }; s.uniforms.time = this.time; vert(s); s.fragmentShader = head + s.fragmentShader.replace("#include <color_fragment>", `${uv} float m=(q.x<0.||q.x>1.||q.y<0.||q.y>1.)?0.:texture2D(info,q).r;
      float w=sin(wp.x*1.6+time*.5+sin(wp.z*1.1))*.5+sin(wp.z*2.2-time*.6+sin(wp.x*.8))*.5; m+=w*.012; vec3 c=mix(vec3(.015,.30,.58),vec3(.02,.42,.66),smoothstep(.02,.09,m)); c=mix(c,vec3(.05,.58,.72),smoothstep(.12,.16,m)); c=mix(c,vec3(.24,.76,.78),smoothstep(.26,.3,m));
      float ring=smoothstep(.025,.0,abs(m-.36-.03*sin(time*.9))); float line=smoothstep(.93,.97,sin(wp.x*2.2+sin(wp.z*3.+time*.4)*1.1)*sin(wp.z*4.1+sin(wp.x*1.3)*1.5-time*.25)); c=mix(c,vec3(1.),max(ring*.75,line*.35*step(m,.12))); diffuseColor.rgb=c;`); };
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(260, 200, 78, 60).rotateX(-Math.PI / 2), sea); sm.receiveShadow = true; sm.frustumCulled = false; this.group.add(g, sm, this.nature(lite));
  }
  private nature(lite: boolean) {
    const g = new THREE.Group(), rnd = seeded(77), o = new THREE.Object3D(), road: THREE.Vector3[] = PATHS.flatMap((r) => Array.from({ length: 30 }, (_, i) => spot(...r.at(i / 29)))), homes = [...PLACES.map((p) => spot(p.lon, p.lat)), ...SITES.map(([x, z]) => new THREE.Vector3(x, 0, z))], cell = new Map<string, THREE.Vector3[]>(), key = (x: number, z: number) => Math.floor(x) + "," + Math.floor(z), put = (v: THREE.Vector3) => { const k = key(v.x, v.z); if (!cell.has(k)) cell.set(k, []); cell.get(k)!.push(v); };
    const free = (v: THREE.Vector3, d: number) => { for (const r of road) if ((r.x - v.x) ** 2 + (r.z - v.z) ** 2 < 1.05 ** 2) return false; for (const h of homes) if ((h.x - v.x) ** 2 + (h.z - v.z) ** 2 < 1.6 ** 2) return false; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const p of cell.get(key(v.x + i, v.z + j)) ?? []) if ((p.x - v.x) ** 2 + (p.z - v.z) ** 2 < d * d) return false; return true; };
    const paint = (geo: THREE.BufferGeometry, f: (y: number) => string) => { const q = geo.index ? geo.toNonIndexed() : geo, p = q.attributes.position, c = new Float32Array(p.count * 3), k = new THREE.Color(); for (let i = 0; i < p.count; i++) { k.set(f(p.getY(i))); c.set([k.r, k.g, k.b], i * 3); } q.setAttribute("color", new THREE.BufferAttribute(c, 3)); q.computeVertexNormals(); return q; }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, flatShading: true });
    const kinds = { pine: paint(new THREE.ConeGeometry(0.24, 0.72, 7).translate(0, 0.46, 0), () => "#2a8a57"), leaf: paint(new THREE.IcosahedronGeometry(0.26, 1).translate(0, 0.36, 0), (y) => (y < 0.28 ? "#3a9148" : "#55b356")), cactus: paint(new THREE.CapsuleGeometry(0.07, 0.3, 3, 7).translate(0, 0.2, 0), () => "#3f9b62"), rock: paint(new THREE.DodecahedronGeometry(0.16).translate(0, 0.05, 0), () => "#a8988c") }, L: Record<keyof typeof kinds, [THREE.Vector3, number][]> = { pine: [], leaf: [], cactus: [], rock: [] }, max = lite ? 560 : 900; let n = 0;
    for (let i = 0; i < 26000 && n < max; i++) { const lon = rnd() * 356 - 178, lat = rnd() * 132 - 54; if (landAt(lon, lat) < 0.68) continue; const y = groundAt(lon, lat), v = spot(lon, lat, y - 0.03), dry = DESERTS.some(([a, b, p, q]) => ((lon - a) / p) ** 2 + ((lat - b) / q) ** 2 < 0.8); if (y > 1.05 || (dry && rnd() < 0.72) || Math.sin(lon * 0.13 + 1) * Math.sin(lat * 0.21) < -0.45 || !free(v, dry ? 0.9 : 0.42)) continue; put(v); n++; L[dry ? (rnd() < 0.5 ? "cactus" : "rock") : lat > 47 || y > 0.55 ? "pine" : "leaf"].push([v, (0.7 + rnd() * 0.7) * (lat > 60 ? 0.85 : 1)]); }
    for (const k of Object.keys(kinds) as (keyof typeof kinds)[]) { const m = new THREE.InstancedMesh(kinds[k], mat, L[k].length); L[k].forEach(([v, s], i) => { o.position.copy(v); o.rotation.y = rnd() * 6; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
    return g;
  }
  update(dt: number, eye: { sees: (x: number, y: number, z: number, r: number) => boolean }) { this.time.value += dt; for (const p of this.parts) p.m.visible = eye.sees(p.x, 0.4, p.z, p.r + 1); }
}

