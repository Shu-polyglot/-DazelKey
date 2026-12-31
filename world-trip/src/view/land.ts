import * as THREE from "three";
import { geoEquirectangular, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import landTopo from "world-atlas/land-110m.json";
import { BOARD } from "../core/board.ts";
import { dirOf, put, R, UP } from "./globe.ts";
import { Kit } from "./kit.ts";

export const seeded = (n: number) => () => { n = (n * 48271) % 2147483647; return n / 2147483647; };
const MW = 2048, MH = 1024, land = feature(landTopo as any, (landTopo as any).objects.land) as any;
/** Land = white, a little rounder than in an atlas, soft at the edge. Every place on land stands on solid ground. */
const canvas = (() => {
  const raw = document.createElement("canvas"); raw.width = MW; raw.height = MH; const g = raw.getContext("2d")!, path = geoPath(geoEquirectangular().fitExtent([[0, 0], [MW, MH]], { type: "Sphere" }).precision(0.05), g);
  g.fillStyle = "#000"; g.fillRect(0, 0, MW, MH); g.fillStyle = g.strokeStyle = "#fff"; g.beginPath(); path(land); g.fill(); g.lineWidth = 9; g.lineJoin = "round"; g.stroke(); g.fillRect(0, MH * 0.965, MW, MH);
  for (const b of BOARD) if (b.place) { const r = b.kind === "seaport" ? 5 : 6.5, y = ((90 - b.lat) / 180) * MH, k = (r / 180) * MH; for (const s of [-1, 0, 1]) { g.beginPath(); g.ellipse(((b.lon + 180) / 360 + s) * MW, y, k / Math.cos((b.lat * Math.PI) / 180), k, 0, 0, 7); g.fill(); } }
  const c = document.createElement("canvas"); c.width = MW; c.height = MH; const q = c.getContext("2d", { willReadFrequently: true })!; q.filter = "blur(5px)"; for (const s of [-1, 0, 1]) q.drawImage(raw, s * MW, 0); return c;
})();
const mask = (() => { const d = canvas.getContext("2d")!.getImageData(0, 0, MW, MH).data, a = new Uint8Array(MW * MH); for (let i = 0; i < a.length; i++) a[i] = d[i * 4]; return a; })();
/** above 0.5 = dry */
export const landAt = (u: THREE.Vector3) => { const lon = Math.atan2(-u.z, u.x), lat = Math.asin(Math.max(-1, Math.min(1, u.y))), x = Math.floor((lon / (2 * Math.PI) + 0.5) * MW) % MW, y = Math.min(MH - 1, Math.floor((0.5 - lat / Math.PI) * MH)); return mask[y * MW + ((x + MW) % MW)] / 255; };
type Zone = [number, number, number, number];
const DESERTS: Zone[] = [[14, 23, 32, 9], [50, 24, 15, 11], [100, 43, 18, 6], [130, -26, 17, 9], [19, -25, 9, 8], [-112, 33, 9, 8], [-70, -22, 4, 9]], JUNGLES: Zone[] = [[-61, -4, 12, 10], [20, 0, 11, 8], [113, 0, 8, 6], [103, 17, 7, 7], [142, -5, 8, 4], [-88, 15, 5, 4]];
const RANGES: [number, number, number, number, number][] = [[82, 32, 13, 4, 14], [-112, 47, 5, 9, 9], [-128, 60, 6, 4, 5], [-70, -28, 3, 9, 8], [61, 60, 4, 6, 4], [12, 46, 5, 2, 4], [130, 62, 10, 6, 6], [38, 9, 5, 4, 4], [-46, 72, 12, 5, 6], [147, -31, 3, 6, 3], [18, 64, 5, 5, 3]];
const inside = (Z: Zone[], lon: number, lat: number) => Math.max(0, ...Z.map(([a, b, p, q]) => 1.25 - ((lon - a) / p) ** 2 - ((lat - b) / q) ** 2));

/** The map of the world as a small flat picture, for the corner of the screen */
export const flatMap = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.fillStyle = "#4DAFDD"; g.fillRect(0, 0, w, h); const l = document.createElement("canvas"); l.width = MW; l.height = MH; const q = l.getContext("2d")!, im = q.createImageData(MW, MH); for (let i = 0; i < mask.length; i++) if (mask[i] > 122) im.data.set([150, 199, 104, 255], i * 4); q.putImageData(im, 0, 0); g.drawImage(l, 0, 0, w, h); return c; };

/** Soft colours of the ground: green, ochre where it is dry, white in the far north */
function paint() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d")!, im = g.createImageData(512, 256), k = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t))), G = k("#8FC45C"), D = k("#EFC776"), J = k("#5DA653"), S = k("#FBF8EF"), T = k("#B9D274");
  for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) { const lon = ((x + 0.5) / 512) * 360 - 180, lat = 90 - ((y + 0.5) / 256) * 180, n = Math.sin(lon * 0.21 + lat * 0.13) * Math.cos(lat * 0.27 - lon * 0.09); let q = mix(G, T, n * 0.9 + 0.2); q = mix(q, J, inside(JUNGLES, lon, lat) * 2); q = mix(q, D, inside(DESERTS, lon, lat) * 2 + n * 0.1); q = mix(q, S, (lat - 67 + n * 3) / 5); q = mix(q, S, (-lat - 60) / 5); im.data.set([...q, 255], (y * 512 + x) * 4); }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}

/** The ball itself: sea, coast and land in one mesh. The coast is worked out for every pixel, so it stays sharp close up. */
export class Land {
  group = new THREE.Group(); private time = { value: 0 }; private way = { value: new THREE.Vector3(0, 1, 0) }; private ray = { value: new THREE.Vector3(1, 0, 0) };
  constructor(lite: boolean) {
    const m = new THREE.CanvasTexture(canvas); m.wrapS = THREE.RepeatWrapping; m.anisotropy = 8; m.generateMipmaps = true; const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.95, envMapIntensity: 0.5 });
    mat.onBeforeCompile = (s) => {
      s.uniforms.mask = { value: m }; s.uniforms.time = this.time; s.uniforms.way = this.way; s.uniforms.ray = this.ray; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 gp;").replace("#include <begin_vertex>", "#include <begin_vertex>\ngp=normalize(position);");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform sampler2D mask;uniform float time;uniform vec3 way,ray;varying vec3 gp;float dry;
        float at(vec3 p){p=normalize(p);return textureLod(mask,vec2(atan(-p.z,p.x)/6.2831853+.5,asin(clamp(p.y,-1.,1.))/3.1415927+.5),0.).r;}
        float hs(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.55);}
        float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
        float hill(vec3 p){return vn(p*7.)*.72+vn(p*17.)*.28;}`).replace("#include <map_fragment>", `
        float L=texture2D(mask,vMapUv).r;float w=max(fwidth(L),.012);dry=smoothstep(.5-w,.5+w,L);vec3 ground=texture2D(map,vMapUv).rgb;
        float shore=smoothstep(.5,.66,L);ground=mix(vec3(.93,.76,.45),ground,shore);ground*=mix(.93,1.,smoothstep(.62,.9,L));
        float near=smoothstep(.0,.5,L);float r1=sin(gp.x*46.+time*.7+sin(gp.z*31.+time*.5)*1.6)*sin(gp.y*52.-time*.6+sin(gp.x*27.)*1.8);float glint=smoothstep(.9,.99,r1)*.05;
        vec3 sea=mix(vec3(.010,.150,.400),vec3(.022,.270,.560),near);sea=mix(sea,vec3(.130,.560,.680),smoothstep(.12,.42,L));sea+=glint*.5;float foam=smoothstep(.41,.45,L)*(1.-smoothstep(.485,.5,L))*(.5+.5*sin(time*.9+L*30.));sea=mix(sea,vec3(.95,.97,.96),foam*.6+smoothstep(.47,.5,L)*.75);
        // the land is a thick slab: hills lit from the side of the sun, a bright edge, a cliff toward the camera and its shadow on the water
        float slope=(hill(gp)-hill(gp+ray*.03))*shore;ground*=1.+clamp(slope*1.5,-.24,.24);float lip=1.-smoothstep(.45,.62,at(gp-way*.0045));ground=mix(ground,ground*1.16+.05,lip*.65);
        float hood=smoothstep(.47,.53,at(gp+ray*.03))*.34;sea*=1.-hood;float spark=pow(max(0.,vn(gp*150.+vec3(time*.55,-time*.4,time*.3))),22.)*smoothstep(.55,.7,vn(gp*9.+time*.05));sea+=spark*1.1*(1.-hood*2.);
        float c1=at(gp+way*.017),c2=at(gp+way*.0085),wall=smoothstep(.48,.52,c1);vec3 rock=mix(vec3(.30,.17,.085),vec3(.62,.41,.21),smoothstep(.3,.75,c2));rock*=.9+.2*vn(gp*vec3(70.,18.,70.));sea=mix(sea,rock,wall);
        diffuseColor.rgb=mix(sea,ground,dry);`).replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(.62,.96,dry);");
    };
    const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 60), mat); ball.receiveShadow = true; this.group.add(ball);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(R * 1.045, 48, 28), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, vertexShader: "varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(p.xyz);gl_Position=projectionMatrix*p;}", fragmentShader: "varying vec3 n,v;void main(){float k=pow(clamp(dot(n,v)*3.1,0.,1.),1.6);gl_FragColor=vec4(.82,.95,1.,k*.6);}" })); this.group.add(glow);
    this.nature(lite); this.group.add(this.shade.mesh);
  }
  /** Trees by climate, palms, cactus and mountains. One draw call for each kind. */
  private nature(lite: boolean) {
    const rnd = seeded(77), o = new THREE.Object3D(), tree = (f: (k: Kit) => void) => { const k = new Kit(); f(k); return k.mesh(true); }, free = (u: THREE.Vector3, d: number) => !UP.some((p, i) => p.angleTo(u) * R < d + (BOARD[i].place ? 3.4 : 1)) && !this.near(u, d);
    const round = tree((k) => { k.cyl(0.045, 0.085, 0.3, "#8a5a36", 0, 0, 0, 6); for (const [x, y, z, r] of [[0, 0.46, 0, 0.25], [-0.17, 0.38, 0.08, 0.17], [0.16, 0.4, -0.08, 0.18], [0.05, 0.62, 0.05, 0.17]]) k.add(new THREE.IcosahedronGeometry(r, 1), "#5fae4b", x, y, z, x * 9, y * 7, 0).tint((_, h) => (h < 0.42 ? ["#2f6f37", (0.42 - h) * 3.4] : ["#a6d668", (h - 0.46) * 2.4])); }), pine = tree((k) => { k.cyl(0.04, 0.06, 0.16, "#7d5638", 0, 0, 0, 6); for (let i = 0; i < 3; i++) k.cone(0.27 - i * 0.065, 0.32, ["#2f7d4c", "#3f945a", "#5bad6c"][i], 0, 0.12 + i * 0.19, 0, 8); }), palm = tree((k) => { k.bar([0, 0, 0], [0.08, 0.6, 0], 0.045, "#b88452", 0.03, 6); for (let j = 0; j < 7; j++) { const a = (j * Math.PI * 2) / 7; k.add(new THREE.ConeGeometry(0.075, 0.42, 4).scale(1, 1, 0.35).rotateZ(-1.95).translate(0.17, 0, 0), j % 2 ? "#2fae57" : "#45c465", 0.08, 0.6, 0, 0, a); } }), cactus = tree((k) => k.add(new THREE.CapsuleGeometry(0.075, 0.34, 4, 8), "#3f9c55", 0, 0.24, 0).add(new THREE.CapsuleGeometry(0.05, 0.13, 4, 8), "#4bae60", 0.14, 0.32, 0).box(0.12, 0.05, 0.05, "#4bae60", 0.09, 0.24, 0)), peak = tree((k) => { for (const [x, z, r, h, n] of [[0, 0, 0.74, 1.12, 9], [0.5, 0.18, 0.46, 0.66, 7], [-0.46, 0.2, 0.42, 0.5, 7]]) k.add(new THREE.ConeGeometry(r, h, n, 3).translate(0, h / 2 - 0.05, 0), "#B08D68", x, 0, z, 0, x * 5, 0).tint((px, y, pz) => { const j = Math.sin(px * 19 + pz * 23) * 0.09; return y > h * 0.6 + j ? ["#ffffff", 1] : y < h * 0.24 ? ["#7f9a55", 0.75] : ["#7d5f48", 0.35 + j * 3]; }); });
    const list: [THREE.Mesh, THREE.Matrix4[]][] = [round, pine, palm, cactus, peak].map((m) => [m, []]), add = (k: number, u: THREE.Vector3, s: number) => { put(o, u, rnd() * 6.3, -0.02); o.scale.setScalar(s); o.updateMatrix(); list[k][1].push(o.matrix.clone()); };
    for (const [a, b, w, d, n] of RANGES) for (let i = 0; i < n; i++) { const u = dirOf(a + (rnd() - 0.5) * 2 * w, b + (rnd() - 0.5) * 2 * d); if (landAt(u) > 0.75 && free(u, 1)) { add(4, u, 0.75 + rnd() * 0.65); this.taken.push(u); } }
    const want = lite ? 170 : 250; for (let i = 0; i < 9000 && list.slice(0, 4).reduce((n, l) => n + l[1].length, 0) < want; i++) { const lat = (Math.asin(rnd() * 2 - 1) * 180) / Math.PI, lon = rnd() * 360 - 180; if (lat < -56 || lat > 76) continue; const u = dirOf(lon, lat); if (landAt(u) < 0.72 || !free(u, 0.35)) continue; const dry = inside(DESERTS, lon, lat), wet = inside(JUNGLES, lon, lat); if (dry > 0.2 && rnd() > 0.24) continue; const clump = Math.sin(lon * 0.35) * Math.cos(lat * 0.4) > -0.15 || wet > 0; if (!clump && rnd() > 0.2) continue; const k = dry > 0.2 ? 3 : lat > 48 ? 1 : wet > 0 ? (rnd() < 0.5 ? 2 : 0) : Math.abs(lat) < 24 ? (rnd() < 0.45 ? 2 : 0) : rnd() < 0.25 ? 1 : 0; add(k, u, 0.85 + rnd() * 0.6); }
    // small clouds that hang over the open sea, never over a road
    const cloud = tree((k) => { for (const [x, y, z, r] of [[0, 0.1, 0, 0.42], [-0.45, 0, 0.05, 0.28], [0.46, 0.02, -0.04, 0.3]]) k.add(new THREE.IcosahedronGeometry(r, 2).scale(1, 0.72, 0.85), "#ffffff", x, y, z).tint((_, h) => ["#c5dfef", 0.1 - h * 2]); }), sky: THREE.Matrix4[] = []; for (let i = 0; i < 900 && sky.length < 20; i++) { const u = dirOf(rnd() * 360 - 180, (Math.asin(rnd() * 1.7 - 0.85) * 180) / Math.PI); if (landAt(u) > 0.2 || !free(u, 1.5) || sky.some((m) => new THREE.Vector3().setFromMatrixPosition(m).normalize().angleTo(u) < 0.2)) continue; put(o, u, rnd() * 6.3, 1.15); o.scale.setScalar(0.8 + rnd() * 0.6); o.updateMatrix(); sky.push(o.matrix.clone()); this.shade.add(u, 0.8); } list.push([cloud, sky]);
    for (const [m, M] of list) { const I = new THREE.InstancedMesh(m.geometry, m.material, Math.max(1, M.length)); I.receiveShadow = true; I.frustumCulled = false; this.group.add(I); this.kinds.push({ I, M, P: M.map((x) => new THREE.Vector3().setFromMatrixPosition(x)) }); for (const x of M) this.shade.add(new THREE.Vector3().setFromMatrixPosition(x).normalize(), (m === cloud ? 0 : m === peak ? 1.05 : 0.42) * x.getMaxScaleOnAxis()); }
  }
  private taken: THREE.Vector3[] = []; private near(u: THREE.Vector3, d: number) { return this.taken.some((p) => p.angleTo(u) * R < d + 0.5); }
  /** soft dark spots where things touch the ground */
  shade = new Shade(); private kinds: { I: THREE.InstancedMesh; M: THREE.Matrix4[]; P: THREE.Vector3[] }[] = []; private eye = new THREE.Vector3(); private wait = 0;
  /** Only what the camera can see is drawn: the list is made again whenever the camera has moved */
  update(dt: number, st: { u: THREE.Vector3; f: THREE.Vector3; camera: THREE.Camera; sees: (p: THREE.Vector3, r: number) => boolean }) {
    this.time.value += dt; this.way.value.copy(st.f); this.ray.value.crossVectors(st.u, st.f).multiplyScalar(0.9).addScaledVector(st.f, -0.43); if ((this.wait -= dt) > 0 || st.camera.position.distanceToSquared(this.eye) < 0.002) return; this.wait = 0.07; this.eye.copy(st.camera.position);
    for (const { I, M, P } of this.kinds) { let n = 0; for (let i = 0; i < M.length; i++) if (st.sees(P[i], 1.3)) I.setMatrixAt(n++, M[i]); I.count = n; I.visible = n > 0; I.instanceMatrix.needsUpdate = true; } this.shade.cull((p, r) => st.sees(p, r));
  }
}

/** Contact shadows: one draw call for all of them */
export class Shade {
  mesh: THREE.InstancedMesh; private M: THREE.Matrix4[] = []; private P: THREE.Vector3[] = [];
  constructor(max = 720, opacity = 0.42) { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!, q = g.createRadialGradient(32, 32, 3, 32, 32, 31); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(0.55, "rgba(255,255,255,.62)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: "#26392f", transparent: true, opacity, depthWrite: false, toneMapped: false }), max); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; }
  add(u: THREE.Vector3, r: number, h = 0.03, rz = r) { const o = put(new THREE.Object3D(), u, 0, h); o.scale.set(r, 1, rz); o.updateMatrix(); this.M.push(o.matrix.clone()); this.P.push(o.position.clone()); }
  cull(sees: (p: THREE.Vector3, r: number) => boolean) { let n = 0; for (let i = 0; i < this.M.length; i++) if (sees(this.P[i], 1.3)) this.mesh.setMatrixAt(n++, this.M[i]); this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; }
}
