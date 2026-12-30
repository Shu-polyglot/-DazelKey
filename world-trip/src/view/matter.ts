import * as THREE from "three";

/* What things are made of. One texture with one page per material, painted by code when the game starts, and one shader for all of them:
   R = lighter / darker, G = height (for bumps), B = rougher / smoother, A = mask (moss for stone and roofs, light for windows).
   Every shape carries `sf` (place on the page, page, height over its own ground) and `eg` (distance to the edges of a flat face), so edges wear off, feet get dirty and moss grows in the damp. */
export const M = { plain: 0, wood: 1, stone: 2, plaster: 3, shingle: 4, bark: 5, cloth: 6, skin: 7, hair: 8, leather: 9, rock: 10, thatch: 11, window: 12, door: 13, earth: 14, metal: 15 } as const;
const PAGES = 16;
/** Share of the corners round shapes are built with: 1 = close-up, less for people and things far from the camera and for phones */
export const LOD = { k: 1 }; export const seg = (n: number, min = 4) => Math.max(min, Math.round(n * LOD.k));
/** Only what is big enough to be seen as a shadow is drawn into the shadow picture: triangles are sorted, large ones first, and the shadow pass stops after them */
export function thin(m: THREE.Mesh, min = 0.11) {
  const g = m.geometry, p = g.attributes.position, sf = g.attributes.sf, n = p.count, big: number[] = [], small: number[] = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); for (let i = 0; i < n; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); const k = sf.getZ(i); (k !== M.earth && k !== M.window && k !== M.door && Math.max(a.distanceTo(b), b.distanceTo(c), a.distanceTo(c)) > min ? big : small).push(i, i + 1, i + 2); }
  const o = big.concat(small); for (const [k, q] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) { const s = q.itemSize, A = q.array as Float32Array, B = new (A.constructor as Float32ArrayConstructor)(A.length); for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) B[i * s + j] = A[o[i] * s + j]; g.setAttribute(k, new THREE.BufferAttribute(B, s, q.normalized)); }
  m.onBeforeShadow = () => g.setDrawRange(0, Math.max(3, big.length)); m.onAfterShadow = () => g.setDrawRange(0, Infinity); return m;
}
/** pages per map unit */
const SCALE = [1.2, 1.7, 1.5, 0.9, 1.9, 1.2, 9, 3, 2.4, 5, 1.1, 2.6, 1, 1, 1.1, 2];
/** roughness of each page; the page itself adds up to 0.12 either way */
const ROUGH = [0.84, 0.82, 0.9, 0.92, 0.85, 0.93, 0.88, 0.6, 0.56, 0.62, 0.92, 0.95, 0.42, 0.78, 0.95, 0.45];
const BUMP = [0.01, 0.02, 0.05, 0.014, 0.055, 0.05, 0.0011, 0.0004, 0.0024, 0.0022, 0.045, 0.024, 0.02, 0.022, 0.04, 0.004];
const hash = (x: number, y: number, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 974711) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

function pages(N: number) {
  /** soft noise that repeats without a seam */
  const field = (n: number, s: number, oct = 3) => { const o = new Float32Array(N * N); let w = 0.57; for (let k = 0; k < oct; k++, n *= 2, w /= 2) { const g = Float32Array.from({ length: n * n }, (_, i) => hash(i % n, Math.floor(i / n), s + k)); for (let y = 0; y < N; y++) { const v = (y / N) * n, j = Math.floor(v), b = v - j, q = b * b * (3 - 2 * b), r0 = (j % n) * n, r1 = ((j + 1) % n) * n; for (let x = 0; x < N; x++) { const u = (x / N) * n, i = Math.floor(u), a = u - i, p = a * a * (3 - 2 * a), i1 = (i + 1) % n; o[y * N + x] += w * ((g[r0 + i] * (1 - p) + g[r0 + i1] * p) * (1 - q) + (g[r1 + i] * (1 - p) + g[r1 + i1] * p) * q); } } } return o; };
  const A = field(4, 1), B = field(16, 9), C = field(64, 23, 1), px = new Uint8Array(N * N * 4 * PAGES), at = (f: Float32Array, x: number, y: number) => f[(((Math.round(y) % N) + N) % N) * N + (((Math.round(x) % N) + N) % N)], K = N / 512;
  const F: ((x: number, y: number, u: number, v: number) => [number, number, number, number])[] = [];
  F[M.plain] = (x, y) => { const a = at(A, x, y), c = at(C, x, y); return [0.5 + (a - 0.5) * 0.28 + (c - 0.5) * 0.06, a * 0.6 + c * 0.4, 0.5 + (a - 0.5) * 0.6, a]; };
  F[M.wood] = (x, y, u) => { const w = at(A, x, y), g = at(B, x * 3 + w * 40 * K, y * 0.25 * 4), f = at(C, x * 4, y), r = 0.5 + 0.5 * Math.sin((u * 14 + w * 1.6) * Math.PI * 2), d = step(0.62, 0.95, r) * 0.55 + step(0.55, 0.75, g) * 0.35; return [0.62 - d * 0.42 + (f - 0.5) * 0.14 + (w - 0.5) * 0.22, 0.75 - d * 0.6 + f * 0.12, 0.5 + d * 0.3, w]; };
  const wall = (x: number, y: number, u: number, v: number, rows: number, per: number) => { const wx = (at(B, x, y) - 0.5) * 0.045, wy = (at(B, y + 90, x) - 0.5) * 0.04, V = (((v + wy) * rows) % rows + rows) % rows, j = Math.floor(V), U0 = (u + wx) * per + hash(j, 3) * 0.8, off = [0, 0, 0], U = ((U0 % per) + per) % per, i = Math.floor(U), cut = (n: number) => 0.32 * (hash((n + per) % per, j, 7) - 0.5); void off; let c = i, l = i + cut(i), r = i + 1 + cut(i + 1); if (U < l) { c = i - 1; r = l; l = i - 1 + cut(i - 1); } else if (U > r) { c = i + 1; l = r; r = i + 2 + cut(i + 2); } const e = Math.min((U - l) * (rows / per) * 1.1, (r - U) * (rows / per) * 1.1, V - j, j + 1 - V); return { e, t: hash((c + per) % per, j, 5) }; };
  F[M.stone] = (x, y, u, v) => { const { e, t } = wall(x, y, u, v, 6, 4), b = at(B, x, y), c = at(C, x, y), f = step(0.03, 0.13, e + (b - 0.5) * 0.06); return [f * (0.42 + t * 0.2 + (b - 0.5) * 0.2 + (c - 0.5) * 0.08) + (1 - f) * 0.2, f * (0.62 + t * 0.2 + b * 0.18) + 0.05, 0.5 + (1 - f) * 0.3, step(0.42, 0.68, at(A, x, y)) * 0.6 + (1 - f) * 0.5]; };
  F[M.plaster] = (x, y, u) => { const a = at(A, x, y), b = at(B, x, y), c = at(C, x, y), run = at(B, x * 2, y * 0.15 * 0 + 40) * step(0.35, 0.7, a), crack = step(0.018, 0, Math.abs(at(B, x + 70, y + 30) - 0.5)) * step(0.55, 0.7, a); void u; return [0.54 + (a - 0.5) * 0.3 + (b - 0.5) * 0.16 - run * 0.06 - crack * 0.2, 0.5 + b * 0.35 + c * 0.15 - crack * 0.5, 0.5 + (b - 0.5) * 0.5, a]; };
  F[M.shingle] = (x, y, u, v) => { const rows = 7, per = 6, V = v * rows, j = Math.floor(V), U = u * per + (j % 2 ? 0.5 : 0) + (at(B, x, y) - 0.5) * 0.08, i = Math.floor(U), f = U - i, t = hash((i + per) % per, j % rows, 2), drop = V - j - 0.1 * t - 0.06 * (at(B, x + 9, y) - 0.5) * 4, side = Math.min(f, 1 - f), gap = 1 - step(0.02, 0.07, side), under = 1 - step(0.02, 0.2, drop); return [(0.36 + t * 0.3 + (at(B, x * 2, y) - 0.5) * 0.18) * (1 - gap * 0.6) * (1 - under * 0.62), (1 - drop * 0.75) * (1 - gap * 0.8) * (1 - under * 0.7), 0.5 + (t - 0.5) * 0.5, step(0.5, 0.72, at(A, x, y)) * 0.8 + under * 0.3]; };
  F[M.bark] = (x, y) => { const w = at(A, x, y), g = at(B, x * 1.0 + w * 70 * K, y * 0.25 * 0 + Math.floor(y / 4)), r = Math.abs(at(B, x * 2 + w * 90 * K, y * 0.5 * 2) - 0.5) * 2, d = 1 - step(0.04, 0.42, r); return [0.62 - d * 0.42 + (g - 0.5) * 0.24, 1 - d * 0.9, 0.55, step(0.45, 0.7, w)]; };
  F[M.cloth] = (x, y) => { const p = 512 / 64, a = Math.sin((x / K / p) * Math.PI * 2), b = Math.sin((y / K / p) * Math.PI * 2), over = (Math.floor(x / K / p) + Math.floor(y / K / p)) % 2 ? a * a : b * b, f = at(A, x, y), c = at(B, x, y); return [0.47 + over * 0.08 + (f - 0.5) * 0.2 + (c - 0.5) * 0.08, over * 0.7 + c * 0.3, 0.5 + (c - 0.5) * 0.5, f]; };
  F[M.skin] = (x, y) => { const a = at(A, x, y), b = at(B, x, y), c = at(C, x, y); return [0.5 + (a - 0.5) * 0.12 + (c - 0.5) * 0.05, b * 0.5 + c * 0.5, 0.4 + (b - 0.5) * 1.1, a]; };
  F[M.hair] = (x, y) => { const w = at(A, x, y), g = at(B, x * 2 + w * 24 * K, Math.floor(y / 6)), f = at(C, x * 2 + w * 30 * K, Math.floor(y / 14)), d = step(0.52, 0.8, g); return [0.4 + g * 0.18 + (f - 0.5) * 0.34 + (w - 0.5) * 0.16 - d * 0.02, g * 0.45 + f * 0.55, 0.4 + (1 - f) * 0.5, w]; };
  F[M.leather] = (x, y) => { const b = at(B, x, y), c = at(C, x, y), e = step(0.035, 0, Math.abs(b - 0.5)); return [0.5 + (at(A, x, y) - 0.5) * 0.24 - e * 0.12 + (c - 0.5) * 0.08, 0.6 - e * 0.5 + c * 0.3, 0.5 + e * 0.4, b]; };
  F[M.rock] = (x, y) => { const a = at(A, x, y), b = at(B, x, y), r = Math.abs(at(A, x * 2 + 60, y * 2) - 0.5) * 2, d = 1 - step(0.02, 0.12, r); return [0.5 + (a - 0.5) * 0.4 + (b - 0.5) * 0.3 - d * 0.22, a * 0.5 + b * 0.5 - d * 0.35, 0.5 + (b - 0.5) * 0.6, step(0.46, 0.66, a)]; };
  F[M.thatch] = (x, y) => { const g = at(C, x * 2, Math.floor(y / 10)), b = at(B, x * 2, Math.floor(y / 5)), row = (y / N * 5) % 1; return [0.34 + g * 0.26 + b * 0.2 - step(0.2, 0, row) * 0.24, g * 0.5 + b * 0.3 + (1 - row) * 0.2, 0.55, at(A, x, y)]; };
  // a window: worn frame, bars, deep panes with an uneven warm light behind them
  F[M.window] = (x, y, u, v) => { const e = Math.min(u, 1 - u, v, 1 - v), bar = Math.min(Math.abs(u - 0.5), Math.abs(v - 0.55)), frame = 1 - step(0.11, 0.13, e), cross = 1 - step(0.022, 0.034, bar), lip = step(0.13, 0.15, e) * (1 - step(0.15, 0.25, Math.min(1 - v, u) + 0.02)), g = at(B, x * 4, y * 0.5 * 2), f = Math.max(frame, cross); return [f * (0.46 + (g - 0.5) * 0.4) + (1 - f) * 0.2, f * 0.9, f ? 0.7 : 0.2, (1 - f) * (1 - lip * 0.75) * (0.55 + (at(A, x, y) - 0.5) * 0.9 + (0.5 - Math.abs(u - 0.5)) * 0.4)]; };
  F[M.door] = (x, y, u, v) => { const n = 5, U = u * n, f = U - Math.floor(U), seam = 1 - step(0.02, 0.09, Math.min(f, 1 - f)), t = hash(Math.floor(U), 1, 4), g = at(B, x * 4, y), band = Math.abs(v - 0.2) < 0.04 || Math.abs(v - 0.8) < 0.04, e = Math.min(u, 1 - u, 1 - v), fr = 1 - step(0.055, 0.07, e), knob = step(0.045, 0.03, Math.hypot((u - 0.8) * 0.6, v - 0.48)); return [Math.max(knob * 1, fr ? 0.68 : band ? 0.22 : (0.46 + (t - 0.5) * 0.22 + (g - 0.5) * 0.3) * (1 - seam * 0.7)), fr ? 0.95 : band ? 0.8 : 0.55 - seam * 0.5 + g * 0.1, 0.5, 0]; };
  F[M.earth] = (x, y) => { const a = at(A, x, y), b = at(B, x, y), c = at(C, x, y), p = step(0.8, 0.9, c) * step(0.4, 0.6, b), lf = step(0.7, 0.78, at(B, x * 2 + 50, y * 2)) * step(0.5, 0.65, c); return [0.42 + (a - 0.5) * 0.4 + (b - 0.5) * 0.34 + p * 0.3 + lf * 0.16, b * 0.5 + c * 0.2 + p * 0.4, 0.5 + (b - 0.5) * 0.6, a]; };
  F[M.metal] = (x, y) => { const b = at(B, x, y), c = at(C, x * 3, Math.floor(y / 4)); return [0.5 + (b - 0.5) * 0.3 + (c - 0.5) * 0.14, c * 0.5 + b * 0.3, 0.4 + (b - 0.5) * 1.2, b]; };
  for (let p = 0; p < PAGES; p++) { const f = F[p]; for (let y = 0, i = p * N * N * 4; y < N; y++) for (let x = 0; x < N; x++, i += 4) { const k = f(x, y, x / N, y / N); px[i] = Math.max(0, Math.min(255, k[0] * 255)); px[i + 1] = Math.max(0, Math.min(255, k[1] * 255)); px[i + 2] = Math.max(0, Math.min(255, k[2] * 255)); px[i + 3] = Math.max(0, Math.min(255, k[3] * 255)); } }
  return px;
}
let kept: THREE.DataArrayTexture | null = null;
export function matter() {
  if (kept) return kept; const N = matchMedia("(pointer:coarse)").matches || innerWidth < 760 ? 256 : 512, t = new THREE.DataArrayTexture(pages(N), N, N, PAGES); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return (kept = t);
}
const list = (a: number[]) => `float[${a.length}](${a.map((v) => v.toFixed(3)).join(",")})`;
/** Teaches a standard material what things are made of */
export function clad(m: THREE.MeshStandardMaterial, person = false) {
  m.customProgramCacheKey = () => "matter" + person; m.onBeforeCompile = (s) => {
    s.uniforms.matter = { value: matter() };
    s.vertexShader = "attribute vec4 sf;attribute vec4 eg;varying vec4 vSf;varying vec4 vEg;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvSf=sf;vEg=eg;");
    s.fragmentShader = `#define MATTER\n${person ? "#define PERSON\n" : ""}uniform highp sampler2DArray matter;varying vec4 vSf;varying vec4 vEg;float gWrap;float gH;vec4 gM;int gL;const float RO[${PAGES}]=${list(ROUGH)};const float BU[${PAGES}]=${list(BUMP)};\n` + s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        gL=int(vSf.z+.5); gM=texture(matter,vec3(vSf.xy,float(gL))); gH=gM.g; gWrap=0.; vec3 col=diffuseColor.rgb;
        if(gL==${M.window}){ col=mix(col*(gM.r*2.),vec3(.05,.045,.04),step(.01,gM.a)); }
        else { col*=.42+gM.r*1.16;
          if(gL==${M.skin}) gWrap=1.; else if(gL!=${M.cloth}&&gL!=${M.hair}&&gL!=${M.leather}){
            vec2 q=(1.-abs(vEg.xy*2.-1.))*vEg.zw*1.27; float d=vEg.z>.002?min(q.x,q.y):1., n=texture(matter,vec3(vSf.xy*.37+.3,0.)).a;
            float worn=smoothstep(.034,.0,d+(gH-.5)*.03)*smoothstep(.25,.65,n); col=mix(col,col*1.5+.03,worn*.55); // light, worn edges
            if(gL==${M.plaster}&&vEg.z>.002) col*=1.-.42*smoothstep(.2,0.,(1.-vEg.y)*2.54*vEg.w); // the shade under the eaves
            float low=smoothstep(.36,-.02,vSf.w+(n-.5)*.3); col=mix(col,vec3(.055,.05,.035),low*.5); // dirt from the ground
            float damp=gL==${M.stone}||gL==${M.rock}||gL==${M.shingle}||gL==${M.bark}||gL==${M.earth}?1.:.35; col=mix(col,vec3(.085,.125,.05)*(.6+gH),clamp((low*.75+gM.a*.34*damp)*smoothstep(.45,.75,n+gM.a*.12),0.,.85)*damp);
            if(gL==${M.earth}&&vEg.z>.002) col=mix(col,vec3(.075,.11,.045)*(.5+gM.r),smoothstep(.17,.02,d+(gH-.5)*.16)*.85); // paths are eaten by moss from the sides
          } }
        diffuseColor.rgb=col;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=clamp(RO[gL]+(gM.b-.5)*.24,.08,1.);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float det=dot(sx,r1)*(gl_FrontFacing?1.:-1.),hb=BU[gL]; vec2 dh=vec2(dFdx(gH),dFdy(gH))*hb; vec3 g=sign(det)*(dh.x*r1+dh.y*r2); float ad=abs(det),gl=length(g); if(ad>1e-12&&gl>1e-12) normal=normalize(ad*normal-g*min(1.,ad*1.1/gl)); }`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\nreflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(${person ? ".12" : ".45"}));`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\nif(gL==${M.window}) totalEmissiveRadiance+=vec3(1.,.46,.13)*gM.a*1.15;`);
  }; return m;
}

/* ---- shapes learn where they lie on their page ---- */
const HSL = { h: 0, s: 0, l: 0 }, C = new THREE.Color();
/** Guess what a colour stands for, for the many small things that only know their colour */
export function guess(c: string): number { C.set(c).getHSL(HSL, THREE.SRGBColorSpace); const h = HSL.h * 360; if (h > 14 && h < 42 && HSL.s > 0.18 && HSL.l < 0.62) return M.wood; if (h > 60 && h < 165 && HSL.s > 0.15) return M.thatch; if (HSL.s < 0.2 && HSL.l < 0.82) return M.stone; return M.plaster; }
const n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
/** Fills `sf` and `eg` of a shape without index. along = direction of the grain; if missing, the grain runs up. A shape may bring its own `uv2` (across, along, both in units). */
export function lay(g: THREE.BufferGeometry, page: number, along: THREE.Vector3 | null, floor = 0, seed = 0) {
  const p = g.attributes.position, N = p.count, sf = new Float32Array(N * 4), own = g.attributes.uv2 as THREE.BufferAttribute | undefined, S = SCALE[page], full = page === M.window || page === M.door, uv = g.attributes.uv, ox = hash(seed, 1) , oy = hash(seed, 2);
  for (let i = 0; i < N; i += 3) {
    if (!own && !(full && uv)) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); n.copy(b).sub(a).cross(v.copy(c).sub(a)).normalize(); v.copy(along ?? up); if (Math.abs(n.dot(v)) > 0.93) v.set(Math.abs(n.x) > 0.7 ? 0 : 1, 0, Math.abs(n.x) > 0.7 ? 1 : 0); v.addScaledVector(n, -n.dot(v)).normalize(); u.crossVectors(v, n); }
    for (let k = i; k < i + 3 && k < N; k++) { if (own) sf.set([own.getX(k) * S + ox, own.getY(k) * S + oy], k * 4); else if (full && uv) sf.set([uv.getX(k), uv.getY(k)], k * 4); else { a.fromBufferAttribute(p, k); sf.set([a.dot(u) * S + ox, a.dot(v) * S + oy], k * 4); } sf[k * 4 + 2] = page; sf[k * 4 + 3] = p.getY(k) - floor; }
  }
  g.setAttribute("sf", new THREE.BufferAttribute(sf, 4)); if (!g.attributes.eg) g.setAttribute("eg", new THREE.BufferAttribute(new Uint8Array(N * 4), 4, true)); g.deleteAttribute("uv"); g.deleteAttribute("uv2"); return g;
}
/** Tells the faces of a box how big they are */
export function edged(g: THREE.BufferGeometry, w: number, h: number, d: number) { const q = new Uint8Array(96), t = g.attributes.uv, D = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let i = 0; i < 24; i++) { const [x, y] = D[i >> 2]; q.set([t.getX(i) * 255, t.getY(i) * 255, Math.min(255, (x / 2.54) * 255), Math.min(255, (y / 2.54) * 255)], i * 4); } g.setAttribute("eg", new THREE.BufferAttribute(q, 4, true)); return g; }
