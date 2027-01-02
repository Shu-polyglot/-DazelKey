import * as THREE from "three";
import { geoEquirectangular, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import landTopo from "world-atlas/land-110m.json";
import { BOARD } from "../core/board.ts";
import { dirOf, put, R, UP } from "./globe.ts";
import { PAINT } from "./kit.ts";
import { geo } from "./models.ts";
import SHAPES from "./shapes.json";
import { DUSK, NIGHT, SUNNY, SURFACE } from "./paint.ts";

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
export const flatMap = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.fillStyle = "#1F6A72"; g.fillRect(0, 0, w, h); const l = document.createElement("canvas"); l.width = MW; l.height = MH; const q = l.getContext("2d")!, im = q.createImageData(MW, MH); for (let i = 0; i < mask.length; i++) if (mask[i] > 122) im.data.set([232, 210, 154, 255], i * 4); q.putImageData(im, 0, 0); g.strokeStyle = "rgba(246,231,194,.16)"; g.lineWidth = 1; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo((i / 12) * w, 0); g.lineTo((i / 12) * w, h); if (i < 6) { g.moveTo(0, (i / 6) * h); g.lineTo(w, (i / 6) * h); } g.stroke(); } g.shadowColor = "#4a2f12"; g.shadowBlur = 3; g.drawImage(l, 0, 0, w, h); return c; };

/** The tints of an old map, laid over parchment: olive, ochre where it is dry, pale in the far north */
function paint() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d")!, im = g.createImageData(512, 256), k = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }, mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t))), G = k("#C9BE74"), D = k("#E4BC72"), J = k("#97A85C"), S = k("#F6EEDA"), T = k("#DCCB88");
  for (let y = 0; y < 256; y++) for (let x = 0; x < 512; x++) { const lon = ((x + 0.5) / 512) * 360 - 180, lat = 90 - ((y + 0.5) / 256) * 180, n = Math.sin(lon * 0.21 + lat * 0.13) * Math.cos(lat * 0.27 - lon * 0.09); let q = mix(G, T, n * 0.9 + 0.2); q = mix(q, J, inside(JUNGLES, lon, lat) * 2); q = mix(q, D, inside(DESERTS, lon, lat) * 2 + n * 0.1); q = mix(q, S, (lat - 67 + n * 3) / 5); q = mix(q, S, (-lat - 60) / 5); im.data.set([...q, 255], (y * 512 + x) * 4); }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}

/** The countries that glow: the outline of up to three hot spots, one in red, one in green, one in blue, soft at the edge. Outlines: Natural Earth, 1:110m, from world-atlas. */
const GW = 1024, GH = 512;
class Glow {
  heat = { value: new THREE.Vector3() }; map: THREE.CanvasTexture; private c = document.createElement("canvas"); private slots = [0, 1, 2].map(() => ({ key: "", on: false, k: 0, age: 9 }));
  constructor() { this.c.width = GW; this.c.height = GH; this.map = new THREE.CanvasTexture(this.c); this.map.wrapS = THREE.RepeatWrapping; this.map.generateMipmaps = false; this.map.minFilter = THREE.LinearFilter; }
  set(keys: string[]) {
    for (const s of this.slots) if (!keys.includes(s.key)) s.on = false; const more = keys.filter((k) => !this.slots.some((s) => s.key === k && s.on)); if (!more.length) return;
    for (const k of more) { const s = this.slots.filter((x) => !x.on).sort((a, b) => a.k - b.k)[0]; if (s) Object.assign(s, { key: k, on: true, k: 0, age: 0 }); } this.draw();
  }
  private draw() {
    const g = this.c.getContext("2d")!; g.globalCompositeOperation = "source-over"; g.filter = "none"; g.fillStyle = "#000"; g.fillRect(0, 0, GW, GH); g.globalCompositeOperation = "lighter"; g.filter = "blur(5px)"; g.lineJoin = "round"; g.lineWidth = 5;
    const X = (lon: number) => ((lon + 180) / 360) * GW, Y = (lat: number) => ((90 - lat) / 180) * GH;
    this.slots.forEach((s, i) => { if (!s.key) return; const b = BOARD.find((q) => q.place?.key === s.key)!, p = new Path2D(); for (const r of (SHAPES as Record<string, number[][]>)[s.key]) { for (let j = 0; j < r.length; j += 2) (j ? p.lineTo(X(r[j]), Y(r[j + 1])) : p.moveTo(X(r[j]), Y(r[j + 1]))); p.closePath(); } const d = new Path2D(); d.ellipse(X(b.lon), Y(b.lat), (6.2 / 360) * GW / Math.cos((b.lat * Math.PI) / 180), (6.2 / 180) * GH, 0, 0, 7); // the sign may stand a little beside the country
      const one = document.createElement("canvas"); one.width = GW; one.height = GH; const q = one.getContext("2d")!; q.fillStyle = q.strokeStyle = ["#f00", "#0f0", "#00f"][i]; q.lineWidth = 5; q.lineJoin = "round"; q.fill(p); q.stroke(p); q.fill(d); g.drawImage(one, 0, 0); });
    this.map.needsUpdate = true;
  }
  /** Lights flare up, then breathe; they go out when the photo is taken */
  update(dt: number) { this.slots.forEach((s, i) => { s.age += dt; s.k += ((s.on ? 1 : 0) - s.k) * Math.min(1, dt * (s.on ? 2.4 : 3.5)); this.heat.value.setComponent(i, s.k < 0.004 ? 0 : s.k * (1 + 0.16 * Math.sin(s.age * 2.6) + 1.1 * Math.exp(-s.age * 1.3))); }); }
}

/** The ball itself: sea, coast and land in one mesh. The coast is worked out for every pixel, so it stays sharp close up. */
export class Land {
  group = new THREE.Group(); glow = new Glow(); private time = { value: 0 }; private way = { value: new THREE.Vector3(0, 1, 0) }; private ray = { value: new THREE.Vector3(1, 0, 0) };
  constructor(lite: boolean) {
    const m = new THREE.CanvasTexture(canvas); m.wrapS = THREE.RepeatWrapping; m.anisotropy = 8; m.generateMipmaps = true; const mat = new THREE.MeshStandardMaterial({ map: paint(), roughness: 0.95, envMapIntensity: 0.5 });
    mat.onBeforeCompile = (s) => {
      s.uniforms.mask = { value: m }; s.uniforms.lit = { value: this.glow.map }; s.uniforms.heat = this.glow.heat; s.uniforms.surface = { value: SURFACE }; s.uniforms.time = this.time; s.uniforms.way = this.way; s.uniforms.ray = this.ray; s.uniforms.dayWay = NIGHT.way; s.uniforms.sunny = SUNNY; s.uniforms.here = NIGHT.here; s.uniforms.nightOn = NIGHT.on; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 gp;").replace("#include <begin_vertex>", "#include <begin_vertex>\ngp=normalize(position);");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nuniform sampler2D mask,surface,lit;uniform vec3 heat;uniform float time;uniform vec3 way,ray,dayWay,here;uniform float nightOn,sunny;varying vec3 gp;float dry;${DUSK}
        float at(vec3 p){p=normalize(p);return textureLod(mask,vec2(atan(-p.z,p.x)/6.2831853+.5,asin(clamp(p.y,-1.,1.))/3.1415927+.5),0.).r;}
        float hs(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.55);}
        float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
        vec3 brush(vec3 p){vec3 w=pow(abs(gp),vec3(5.));w/=w.x+w.y+w.z;return texture2D(surface,p.zy).rgb*w.x+texture2D(surface,p.xz).rgb*w.y+texture2D(surface,p.xy).rgb*w.z;}
        float hill(vec3 p){return vn(p*7.)*.72+vn(p*17.)*.28;}`).replace("#include <map_fragment>", `
        float L=texture2D(mask,vMapUv).r;float w=max(fwidth(L),.012);dry=smoothstep(.5-w,.5+w,L);vec3 ground=texture2D(map,vMapUv).rgb;
        vec3 T1=brush(gp*3.1),T2=brush(gp*9.+vec3(time*.004,0.,time*.003));float stroke=(T1.r-.5)*.55+(T2.r-.5)*.45;
        float shore=smoothstep(.5,.62,L);ground=mix(vec3(.90,.74,.45),ground,shore);ground*=1.+stroke*.34;ground+=stroke*vec3(.05,.035,-.01);
        float fibre=vn(gp*vec3(16.,130.,16.)+T1.g)-.5;ground*=1.+fibre*.10;ground=mix(ground,ground*vec3(.86,.72,.50),(1.-smoothstep(.5,.80,L))*.55);
        float near=smoothstep(.0,.5,L);vec3 sea=mix(vec3(.008,.115,.135),vec3(.014,.185,.205),near);sea=mix(sea,vec3(.055,.33,.33),smoothstep(.12,.45,L));sea=mix(sea,mix(vec3(.012,.20,.42),vec3(.06,.50,.62),smoothstep(.05,.45,L)),sunny*.85);
        float swell=sin(gp.x*46.+time*.7+sin(gp.z*31.+time*.5)*1.6)*sin(gp.y*52.-time*.6+sin(gp.x*27.)*1.8);sea*=1.+stroke*.55+swell*.05;sea+=smoothstep(.76,.95,T2.r+swell*.12)*vec3(.05,.10,.09);
        // lines of an engraver: the grid of the globe, and the ripples that follow every coast
        float lo=atan(-gp.z,gp.x)*3.8197186,la=asin(clamp(gp.y,-1.,1.))*3.8197186,wa=fwidth(la)*1.1+.006,wo=min(.5,length(vec2(dFdx(gp.x),dFdy(gp.x)))+length(vec2(dFdx(gp.z),dFdy(gp.z))))*3.2/max(.08,sqrt(1.-gp.y*gp.y))+.006;
        float grid=max(1.-smoothstep(0.,wa,abs(fract(la+.5)-.5)),1.-smoothstep(0.,wo,abs(fract(lo+.5)-.5)))*smoothstep(1.3,1.1,abs(gp.y)*1.22);sea=mix(sea,vec3(.62,.55,.34),grid*.20);ground*=1.-grid*.13;
        float edge=L+(T2.r-.5)*.035,rw=fwidth(L)*.8+.010,rip=0.;rip+=(1.-smoothstep(0.,rw,abs(edge-.40)))*.62;rip+=(1.-smoothstep(0.,rw,abs(edge-.27)))*.42;rip+=(1.-smoothstep(0.,rw,abs(edge-.14)))*.26;sea=mix(sea,vec3(.80,.72,.48),rip*(.72+.28*sin(time*.6+L*24.)));
        // the land is a thick slab: hills lit from the side of the sun, a bright edge, a cliff toward the camera and its shadow on the water
        float slope=(hill(gp)-hill(gp+ray*.03))*shore;ground*=1.+clamp(slope*1.5,-.24,.24);float lip=1.-smoothstep(.45,.62,at(gp-way*.0045));ground=mix(ground,ground*1.14+.05,lip*.6);ground*=1.-(1.-smoothstep(.012,.05,abs(L-.515)))*.45;
        float hood=smoothstep(.45,.55,at(gp+ray*.03))*.42;sea*=1.-hood;
        float c1=at(gp+way*.017),c2=at(gp+way*.0085),wall=smoothstep(.48,.52,c1);vec3 rock=mix(vec3(.20,.10,.035),vec3(.56,.36,.15),smoothstep(.3,.75,c2));rock*=.8+.45*T2.b;sea=mix(sea,rock,wall);
        diffuseColor.rgb=mix(sea,ground,dry);`).replace("#include <opaque_fragment>", `{float dk=dusk(normalize(gp));outgoingLight*=mix(vec3(1.),vec3(.36,.47,.62),dk);
        // towns light their lamps: small dots, close together where people live
        vec3 cp=normalize(gp)*62.,ci=floor(cp),cf=fract(cp)-.5;float town=smoothstep(.50,.74,vn(ci*.13+3.7)),h1=hs(ci+9.1);float lamp=smoothstep(.30,.02,length(cf+(vec3(hs(ci),hs(ci+2.),hs(ci+5.))-.5)*.45))*step(1.-town*.62,h1);outgoingLight+=vec3(1.,.62,.22)*lamp*dry*smoothstep(.35,.9,dk)*(1.1+.25*sin(time*1.7+h1*40.));}
        // a hot spot: the whole country glows, with a bright border and light that spills over it
        if(heat.x+heat.y+heat.z>0.){vec3 F=texture2D(lit,vMapUv).rgb,In=smoothstep(.42,.58,F)*heat,Rim=(1.-smoothstep(.0,.13,abs(F-.54)))*heat,Sp=smoothstep(.02,.5,F)*heat;float a=max(In.x,max(In.y,In.z)),b=max(Rim.x,max(Rim.y,Rim.z)),c=max(Sp.x,max(Sp.y,Sp.z));
        float flow=.5+.5*sin(vn(gp*9.+time*.12)*9.+time*1.3);outgoingLight+=vec3(1.,.36,.0)*c*mix(.5,.06,dry);outgoingLight=mix(outgoingLight,mix(vec3(1.25,.27,.0),vec3(1.5,.80,.0),flow)*(.85+T1.g*.3),clamp(a*.84,0.,.94)*dry);outgoingLight+=vec3(2.2,1.7,.4)*b*mix(.45,1.1,dry);}
        #include <opaque_fragment>`).replace("#include <roughnessmap_fragment>", "float roughnessFactor=mix(.52+stroke*.3,.96,dry);");
    };
    const ball = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 60), mat); ball.receiveShadow = true; this.group.add(ball);
    const glow = new THREE.Mesh(new THREE.SphereGeometry(R * 1.045, 48, 28), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, vertexShader: "varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(p.xyz);gl_Position=projectionMatrix*p;}", fragmentShader: "varying vec3 n,v;void main(){float k=pow(clamp(dot(n,v)*3.1,0.,1.),1.6);gl_FragColor=vec4(.96,.88,.66,k*.34);}" })); this.group.add(glow);
    this.nature(lite); this.group.add(this.shade.mesh);
  }
  /** Trees by climate, palms, cactus, rocks and mountains, all shaped in Blender. Two or three sorts of each, leaning and growing unevenly; one draw call for each sort. */
  private nature(lite: boolean) {
    const rnd = seeded(77), o = new THREE.Object3D(), tip = new THREE.Quaternion(), ax = new THREE.Vector3(), SORT = { round: 2, pine: 2, palm: 1, cactus: 1, peak: 2, rock: 1, cloud: 2 }, list = new Map<string, THREE.Matrix4[]>(), free = (u: THREE.Vector3, d: number) => !UP.some((p, i) => p.angleTo(u) * R < d + (BOARD[i].place ? 3.4 : 1.15)) && !this.near(u, d);
    const add = (k: keyof typeof SORT, u: THREE.Vector3, s: number, h = -0.02) => { const i = Math.floor(rnd() * SORT[k]), n = `n_${k}${k === "cactus" ? "" : i}`, lean = k === "cloud" || k === "peak" ? 0.03 : 0.16; put(o, u, rnd() * 6.3, h); o.quaternion.multiply(tip.setFromAxisAngle(ax.set(rnd() - 0.5, 0, rnd() - 0.5).normalize(), rnd() * lean)); o.scale.set(s * (0.9 + rnd() * 0.2), s * (0.82 + rnd() * 0.38), s * (0.9 + rnd() * 0.2)); o.updateMatrix(); if (!list.has(n)) list.set(n, []); list.get(n)!.push(o.matrix.clone()); };
    for (const [a, b, w, d, n] of RANGES) for (let i = 0; i < n; i++) { const u = dirOf(a + (rnd() - 0.5) * 2 * w, b + (rnd() - 0.5) * 2 * d); if (landAt(u) > 0.75 && free(u, 1)) { add("peak", u, 0.75 + rnd() ** 2 * 0.85); this.taken.push(u); } }
    // groves: a few big trees, smaller ones close to them, then nothing for a while
    const want = lite ? 105 : 150; let n = 0; for (let i = 0; i < 4000 && n < want; i++) {
      const lat = (Math.asin(rnd() * 2 - 1) * 180) / Math.PI, lon = rnd() * 360 - 180; if (lat < -56 || lat > 76) continue; const u = dirOf(lon, lat); if (landAt(u) < 0.72 || !free(u, 0.4)) continue; const dry = inside(DESERTS, lon, lat), wet = inside(JUNGLES, lon, lat); if (dry > 0.2 && rnd() > 0.3) continue;
      const k = dry > 0.2 ? "cactus" : lat > 48 ? "pine" : wet > 0 ? (rnd() < 0.5 ? "palm" : "round") : Math.abs(lat) < 24 ? (rnd() < 0.5 ? "palm" : "round") : rnd() < 0.2 ? "pine" : "round", many = dry > 0.2 ? 1 : 1 + Math.floor(rnd() ** 1.6 * 6); add(k, u, 1.05 + rnd() * 0.6); n++; if (rnd() < 0.3) { const q = dirOf(lon + (rnd() - 0.5) * 5, lat + (rnd() - 0.5) * 4); if (landAt(q) > 0.7 && free(q, 0.2)) add("rock", q, 0.8 + rnd() * 1.1); }
      for (let j = 1; j < many; j++) { const a = rnd() * 6.3, d = 1.2 + rnd() * 2.2, q = dirOf(lon + (Math.cos(a) * d) / Math.max(0.3, Math.cos((lat * Math.PI) / 180)), lat + Math.sin(a) * d); if (landAt(q) > 0.72 && free(q, 0.3)) { add(k, q, 0.55 + rnd() * 0.65); n++; } } }
    // clouds hang over the open sea, never over a road
    const sky: THREE.Vector3[] = []; for (let i = 0; i < 900 && sky.length < 12; i++) { const u = dirOf(rnd() * 360 - 180, (Math.asin(rnd() * 1.7 - 0.85) * 180) / Math.PI); if (landAt(u) > 0.2 || !free(u, 1.5) || sky.some((m) => m.angleTo(u) < 0.26)) continue; sky.push(u); add("cloud", u, 0.8 + rnd() * 0.55, 1.35); this.shade.add(u, 0.9); }
    for (const [k, M] of list) { const I = new THREE.InstancedMesh(geo(k), PAINT, M.length), c = k.startsWith("n_cloud"); I.receiveShadow = true; I.castShadow = !lite && !c; I.frustumCulled = false; this.group.add(I); this.kinds.push({ I, M, P: M.map((x) => new THREE.Vector3().setFromMatrixPosition(x)) }); if (!c) for (const x of M) this.shade.add(new THREE.Vector3().setFromMatrixPosition(x).normalize(), (k.startsWith("n_peak") ? 1.05 : k.startsWith("n_rock") ? 0.24 : 0.42) * x.getMaxScaleOnAxis()); }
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
  constructor(max = 720, opacity = 0.42) { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d")!, q = g.createRadialGradient(32, 32, 3, 32, 32, 31); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(0.55, "rgba(255,255,255,.62)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: "#204c51", transparent: true, opacity, depthWrite: false, toneMapped: false }), max); this.mesh.count = 0; this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; }
  add(u: THREE.Vector3, r: number, h = 0.03, rz = r) { const o = put(new THREE.Object3D(), u, 0, h); o.scale.set(r, 1, rz); o.updateMatrix(); this.M.push(o.matrix.clone()); this.P.push(o.position.clone()); }
  cull(sees: (p: THREE.Vector3, r: number) => boolean) { let n = 0; for (let i = 0; i < this.M.length; i++) if (sees(this.P[i], 1.3)) this.mesh.setMatrixAt(n++, this.M[i]); this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; }
}
