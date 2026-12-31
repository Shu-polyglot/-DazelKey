import "@fontsource-variable/manrope/wght.css";
import "@fontsource-variable/noto-sans-jp/wght.css";
import "./style.css";
import "./rpg.css";
import "./poster.css";
import * as THREE from "three";
import { chooseAction } from "./core/ai.ts";
import { START } from "./core/board.ts";
import { PLACES, photoOf } from "./core/world.ts";
import type { GameState, PlayerSetup } from "./core/types.ts";
import { firstLang, lang, t, useLang, type Lang } from "./i18n.ts";
import { lookKey, type Look } from "./avatar.ts";
import { JA } from "./ja.ts";
import { dropPhotos, minis, saved, trip } from "./store.ts";
import { Director, type View } from "./director.ts";
import { LocalSession } from "./session/local.ts";
import { Stage } from "./view/stage.ts";
import { BoardView } from "./view/board.ts";
import { Kit } from "./view/kit.ts";
import { landmark } from "./view/landmarks.ts";
import { FONT } from "./view/look.ts";
import { Tokens } from "./view/tokens.ts";
import { CHARA, limbs, makeTraveler } from "./view/travelers.ts";
import { h } from "./ui/dom.ts";
import { curtain } from "./ui/curtain.ts";
import { titleScreen } from "./ui/title.ts";

const ui = document.getElementById("ui")!;
const wear = () => { document.documentElement.lang = lang(); document.title = t("HOT SPOT HUNT | A 3D board game across the world"); }; useLang(firstLang(saved.lang(), navigator.languages ?? [navigator.language])); wear(); ui.replaceChildren(h("p", { class: "boot" }, t("Packing the planet…")));
boot().catch((e) => { console.error(e); ui.replaceChildren(h("p", { class: "boot" }, t("The 3D view could not start. Please update your browser or try another device."))); });

async function boot() {
  const letters = PLACES.map((p) => p.name + (JA[p.name] ?? "")).join("") + (JA["HOT SPOT"] ?? "") + "HOT SPOT0123456789";
  await Promise.race([Promise.all([document.fonts.load(`900 40px ${FONT}`, letters), document.fonts.load(`700 16px ${FONT}`, letters)]), new Promise((r) => setTimeout(r, 4000))]); await new Promise((r) => setTimeout(r, 30));
  const stage = new Stage(document.getElementById("stage")!), board = new BoardView(stage), tokens = new Tokens(stage), store = new Map<string, string>(), once = (k: string, f: () => string) => { let v = store.get(k); if (!v) store.set(k, (v = f())); return v; };
  const faces = CHARA.map((_, i) => { const g = makeTraveler(i); g.rotation.y = 0.3; return photo(stage, [g], 0.8, 0.66); });
  const portrait = (l: Look) => once("face" + lookKey(l), () => shoot(l, "head", 0.3, 224)), shoot = (l: Look, part: "head" | "body", turn: number, N: number) => { const g = makeTraveler(0, l); g.rotation.y = turn; return part === "head" ? photo(stage, [g], 0.8, 0.68, 0.08, N) : photo(stage, [g], 0.53, 1.2, 0.08, N); };
  dropPhotos();
  const view: View = { stage, board, tokens, pic: { faces, sight: (k) => once(k, () => { const g = landmark(PLACES.find((p) => p.key === k)!.toy); g.rotation.y = 0.4; return photo(stage, [g], 0.7, 2.15, 0.3, 192); }), goods: (id) => once("goods" + id, () => souvenir(stage, null, id)), portrait, snap: (c, k, l) => once(c + k + (l ? lookKey(l) : ""), () => souvenir(stage, c, k, l)) } };
  const title = () => { board.signsOn = false; const wide = innerWidth > innerHeight; stage.inset(0, wide ? innerHeight * 0.3 : innerHeight * 0.24, wide ? 380 : 0, wide ? 0 : 330); stage.cruise({ view: wide ? 9.5 : 10.5, pitch: 0.92, sink: 0.35 }); stage.renderer.domElement.setAttribute("aria-label", t("3D globe. Drag to look around, pinch or scroll to zoom.")); titleScreen(ui, { faces, portrait, shoot, dress: (looks) => tokens.setup([0, 1, 2, 3], [START, START, START, START], looks), sight: view.pic.sight, start: play, resume: () => { const s = trip.load(); if (s) play(s); }, setLang }); }, setLang = (l: Lang) => { useLang(l); saved.setLang(l); wear(); board.relabel(); title(); }, play = (p: PlayerSetup[] | GameState, seed?: number): Director => { const again = Array.isArray(p) ? p : p.players.map(({ name, chara, kind, you }) => ({ name, chara, kind, you })), d = new Director(ui, view, new LocalSession(p, minis.recent(), seed), title, () => { play(again); }); if (debug) (window as any).G.director = d; return d; };
  const debug = new URLSearchParams(location.search).has("debug"); if (debug) Object.assign(window, { G: { ...view, play, title, curtain, advise: chooseAction } }); stage.hidden = () => curtain.covers; title(); stage.cut();
}

const LOW = -60; // far below the map, where the horizon rule of the big camera does not apply
/** Small picture rendered off screen; transparent unless a sky is given */
function photo(stage: Stage, G: THREE.Object3D[], y: number, size: number, tip = 0.08, N = 224, sky?: string) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(20, 1, 0.1, 60), rt = new THREE.WebGLRenderTarget(N, N, { samples: 4, colorSpace: THREE.SRGBColorSpace }), buf = new Uint8Array(N * N * 4), r = stage.renderer, l = new THREE.DirectionalLight("#fff6e6", 2.6), d = size / 2 / Math.tan(Math.PI / 18), all = new THREE.Group(); all.position.y = LOW; all.add(...G); l.position.set(-2, 3, 4);
  s.add(all, l, new THREE.HemisphereLight("#ffffff", "#ffd9c2", 1.9)); if (sky) s.background = new THREE.Color(sky); c.position.set(0, LOW + y + Math.sin(tip) * d, Math.cos(tip) * d); c.lookAt(0, LOW + y, 0); const old = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, N, N, buf); r.setRenderTarget(null); r.setClearColor(old, a); rt.dispose(); all.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  const o = document.createElement("canvas"); o.width = o.height = N; const x = o.getContext("2d")!, im = x.createImageData(N, N); for (let i = 0; i < N; i++) im.data.set(buf.subarray((N - 1 - i) * N * 4, (N - i) * N * 4), i * N * 4); x.putImageData(im, 0, 0); return o.toDataURL(sky ? "image/jpeg" : "image/png", 0.86);
}
const PRINT = ["#A9CFD6", "#E8D4A8", "#BCDADC", "#E3C1A6"];
/** A souvenir: the landmark, something to buy or to taste, and the traveler who waves (or nobody, on the postcard) */
function souvenir(stage: Stage, chara: number | null, id: string, look?: Look) {
  const { key, theme } = photoOf(id), P = PLACES.find((p) => p.key === key)!, l = landmark(P.toy), n = PLACES.indexOf(P), side = n % 2 ? 1 : -1, G: THREE.Object3D[] = [l]; l.rotation.y = -side * 0.18; l.position.set(side * (chara === null ? 0.1 : 0.24), 0, theme === 1 ? 0 : -0.35);
  if (chara !== null) { const t = makeTraveler(chara, look), b = limbs(t); t.position.set(-side * 0.52, -0.12, 1.35); t.scale.setScalar(1.02); t.rotation.y = side * 0.2; b.arms[n % 2].rotation.z = (n % 2 ? 1 : -1) * 2.3; b.elbows[n % 2].rotation.x = -0.5; b.head.rotation.z = side * 0.1; G.push(t); }
  if (theme !== 1) { const q = theme ? meal(n) : wares(n); q.position.set(side * (chara === null ? -0.05 : 0.42), -0.12, 1.25); q.scale.setScalar(chara === null ? 1.45 : 1); G.push(q); }
  G.push(new THREE.Mesh(new THREE.CircleGeometry(14, 40).rotateX(-Math.PI / 2).translate(0, -0.12, 0), new THREE.MeshStandardMaterial({ color: ["#8BAE78", "#E8D4A8", "#C9B58C"][n % 3], roughness: 1 }))); return photo(stage, G, 0.72, 2.0, 0.12, 256, PRINT[(n + theme) % 4]);
}
/** What is sold and eaten in the twelve countries, one small toy for each */
const SHOP: ((k: Kit) => void)[] = [
  (k) => { for (const [x, c] of [[-0.24, "#D4687C"], [0, "#E5A34D"], [0.24, "#8674A6"]] as [number, string][]) k.box(0.15, 0.2, 0.12, c, x, 0.3, 0).cyl(0.035, 0.035, 0.05, "#F7F3EA", x, 0.5, 0).ball(0.05, "#E5A34D", x, 0.58, 0); }, // perfume
  (k) => { for (const [x, c] of [[-0.2, "#C9604F"], [0.2, "#477F98"]] as [number, string][]) k.add(new THREE.CylinderGeometry(0.25, 0.25, 0.03, 18, 1, false, -1.05, 2.1).rotateX(Math.PI / 2).rotateZ(Math.PI), c, x, 0.32, 0.05).cyl(0.03, 0.03, 0.05, "#F7F3EA", x, 0.3, 0.06); }, // fans
  (k) => { for (const [x, y] of [[-0.22, 0.3], [0.02, 0.3], [0.26, 0.3], [-0.1, 0.4], [0.14, 0.4]]) k.box(0.21, 0.09, 0.15, y > 0.35 ? "#8BAE78" : "#A6C495", x, y, 0); }, // soap
  (k) => { k.box(0.34, 0.42, 0.03, "#E8D4A8", -0.17, 0.3, 0).ball(0.05, "#C9604F", -0.17, 0.58, 0.02).box(0.16, 0.05, 0.035, "#477F98", -0.17, 0.42, 0.003); for (const y of [0.33, 0.41]) k.add(new THREE.CylinderGeometry(0.05, 0.05, 0.34, 12).rotateZ(Math.PI / 2), "#D9C294", 0.2, y, 0); }, // papyrus
  (k) => { for (const [x, c] of [[-0.2, "#C9604F"], [0.2, "#477F98"]] as [number, string][]) { k.ball(0.13, "#8B6248", x, 0.5, -0.02).add(new THREE.TorusGeometry(0.16, 0.035, 8, 24), c, x, 0.46, 0.06).add(new THREE.TorusGeometry(0.11, 0.028, 8, 24), "#E5A34D", x, 0.48, 0.09); } }, // necklaces
  (k) => { for (const [i, c] of ["#C9604F", "#E5A34D", "#8674A6", "#4F9C98"].entries()) k.box(0.15, 0.3, 0.05, c, -0.28 + i * 0.19, 0.26, 0.1).add(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 10).rotateX(Math.PI / 2), c, -0.28 + i * 0.19, 0.56, 0.06); k.add(new THREE.CylinderGeometry(0.02, 0.02, 0.78, 8).rotateZ(Math.PI / 2), "#5d3f2c", 0, 0.56, 0.06); }, // scarves
  (k) => { for (const [x, s] of [[-0.2, 1], [0.2, 0.8]]) k.cyl(0.15 * s, 0.11 * s, 0.17 * s, "#C98A3A", x, 0.3, 0, 14).cyl(0.16 * s, 0.16 * s, 0.03, "#8B6248", x, 0.3 + 0.16 * s, 0, 14).add(new THREE.TorusGeometry(0.13 * s, 0.018, 6, 18, Math.PI), "#8B6248", x, 0.32 + 0.16 * s, 0); }, // baskets
  (k) => { k.ball(0.14, "#F7F3EA", -0.14, 0.43, 0, 1.1, 0.85, 1).cyl(0.05, 0.05, 0.03, "#477F98", -0.14, 0.54, 0).ball(0.025, "#E5A34D", -0.14, 0.59, 0).bar([-0.02, 0.42, 0], [0.09, 0.51, 0], 0.024, "#F7F3EA", 0.018, 8); for (const x of [0.17, 0.32]) k.cyl(0.065, 0.045, 0.09, "#F7F3EA", x, 0.3, 0.05).cyl(0.055, 0.055, 0.01, "#8B6248", x, 0.385, 0.05); }, // tea
  (k) => { for (const [x, c, z] of [[-0.16, "#C98A3A", 0], [0.18, "#8B6248", 0.06]] as [number, string, number][]) k.bar([x - 0.14, 0.32, z], [x, 0.6, z], 0.045, c, 0.04, 8).bar([x, 0.6, z], [x + 0.14, 0.32, z], 0.045, c, 0.04, 8).ball(0.04, "#F0E4CC", x, 0.58, z + 0.03); }, // boomerangs
  (k) => { for (const [x, c] of [[-0.2, "#477F98"], [0.2, "#C9604F"]] as [number, string][]) k.ball(0.15, c, x, 0.36, 0, 1, 0.8, 1).cyl(0.13, 0.15, 0.025, "#F7F3EA", x, 0.33, 0.14, 18).ball(0.025, "#F7F3EA", x, 0.485, 0); }, // caps
  (k) => { for (const [x, c, d] of [[-0.2, "#C9604F", "#E5A34D"], [0.2, "#4F9C98", "#F7F3EA"]] as [number, string, string][]) k.cone(0.15, 0.3, c, x, 0.32, 0, 18).cyl(0.155, 0.155, 0.05, d, x, 0.32, 0, 18).ball(0.055, d, x, 0.64, 0).ball(0.03, d, x - 0.15, 0.27, 0.03).ball(0.03, d, x + 0.15, 0.27, 0.03); }, // hats
  (k) => { for (const [i, c] of ["#8BAE78", "#E5A34D", "#D4687C"].entries()) for (const s of [-0.055, 0.055]) k.ball(0.1, c, -0.25 + i * 0.25 + s, 0.33, 0, 0.48, 0.22, 1).bar([-0.25 + i * 0.25 + s, 0.38, 0.05], [-0.25 + i * 0.25 + s, 0.34, -0.03], 0.014, "#F7F3EA", 0.014, 6); }, // sandals
];
function wares(n: number) { const k = new Kit(); k.box(0.86, 0.26, 0.36, "#8B6248").box(0.92, 0.04, 0.42, "#F0E4CC", 0, 0.26, 0); SHOP[(n - 1) % 12](k); return k.mesh(true); }
const round = (n: number, r: number, f: (x: number, z: number, i: number) => void) => { for (let i = 0; i < n; i++) f(Math.cos((i / n) * Math.PI * 2 + 0.3) * r, Math.sin((i / n) * Math.PI * 2 + 0.3) * r, i); };
const DISH: ((k: Kit) => void)[] = [
  (k) => { for (const [x, z] of [[-0.11, -0.06], [0.12, 0.05]]) for (let i = 0; i < 7; i++) { const a = 0.4 + (i / 6) * 2.4, w = 0.045 + 0.04 * Math.sin((i / 6) * Math.PI); k.ball(w, i % 2 ? "#D9A15B" : "#C98A3A", x + Math.cos(a) * 0.12, 0.31, z + Math.sin(a) * 0.1 - 0.04, 1.1, 1, 1.2); } }, // croissants
  (k) => { k.cyl(0.29, 0.27, 0.05, "#3b3f42", 0, 0.27, 0, 28).cyl(0.26, 0.26, 0.02, "#EBB84E", 0, 0.305, 0, 28); round(6, 0.16, (x, z, i) => k.ball(0.045, i % 2 ? "#C9604F" : "#3b4a56", x, 0.335, z, 1.3, 0.6, 1)); round(5, 0.08, (x, z) => k.ball(0.026, "#5E8F5A", x, 0.335, z)); }, // paella
  (k) => { k.cyl(0.27, 0.17, 0.11, "#477F98", 0, 0.27, 0, 24); round(7, 0.15, (x, z, i) => k.ball(0.07, ["#C9604F", "#8BAE78", "#5E8F5A"][i % 3], x, 0.39, z)); for (const [x, z] of [[-0.06, 0.02], [0.07, -0.03], [0.02, 0.1]]) k.box(0.09, 0.07, 0.09, "#F7F3EA", x, 0.4, z); }, // salad
  (k) => { round(6, 0.16, (x, z, i) => k.ball(0.07, i % 2 ? "#8B5A34" : "#A86D3C", x, 0.33, z, 1.25, 0.9, 0.9)); for (const [x, z] of [[-0.05, 0], [0.07, 0.03]]) k.ball(0.07, "#C98A3A", x, 0.41, z).ball(0.028, "#F7F3EA", x, 0.475, z); }, // date sweets
  (k) => { for (const [z, r] of [[-0.08, 0.2], [0.09, -0.15]]) { k.add(new THREE.CapsuleGeometry(0.07, 0.3, 6, 14).rotateZ(Math.PI / 2 + r), "#EBB84E", 0.02, 0.36, z); for (let i = -2; i < 3; i++) k.ball(0.028, "#8B6248", 0.02 + i * 0.06, 0.425, z + 0.01 * i); k.ball(0.07, "#8BAE78", -0.2, 0.35, z, 1.4, 0.8, 0.9); } }, // corn
  (k) => { k.cyl(0.18, 0.12, 0.12, "#C97955", 0.09, 0.27, 0.02, 24).cyl(0.16, 0.16, 0.015, "#C9702E", 0.09, 0.385, 0.02, 24).ball(0.035, "#5E8F5A", 0.12, 0.405, 0.05).ball(0.045, "#E5A34D", 0.05, 0.4, -0.02).ball(0.13, "#F7F3EA", -0.19, 0.29, 0, 0.9, 0.75, 1.1); }, // curry
  (k) => { k.ball(0.15, "#F7F3EA", -0.12, 0.3, 0, 1, 0.75, 1); for (let i = 0; i < 5; i++) k.ball(0.09, "#EBA93A", 0.06 + i * 0.05, 0.32, 0.02, 0.35, 0.75, 1.25); k.ball(0.03, "#5E8F5A", -0.12, 0.42, 0.02); }, // mango rice
  (k) => { k.cyl(0.29, 0.29, 0.08, "#C98A3A", 0, 0.26, 0, 28).cyl(0.26, 0.26, 0.02, "#F0E4CC", 0, 0.34, 0, 28); round(6, 0.165, (x, z) => k.ball(0.078, "#F7F0DC", x, 0.39, z, 1, 0.85, 1).ball(0.022, "#E8D9B4", x, 0.46, z)); k.ball(0.078, "#F7F0DC", 0, 0.4, 0, 1, 0.9, 1).ball(0.022, "#E8D9B4", 0, 0.48, 0); }, // dumplings
  (k) => { k.cyl(0.23, 0.18, 0.13, "#C98A3A", 0, 0.28, 0, 26).cyl(0.245, 0.245, 0.03, "#D9A15B", 0, 0.41, 0, 26).ball(0.19, "#D9A15B", 0, 0.425, 0, 1, 0.3, 1); round(4, 0.08, (x, z) => k.ball(0.022, "#8B4A2B", x, 0.475, z)); }, // meat pie
  (k) => { k.cyl(0.18, 0.18, 0.06, "#C98A3A", 0, 0.285, 0).cyl(0.2, 0.2, 0.035, "#8BAE78", 0, 0.345, 0).cyl(0.18, 0.18, 0.05, "#7a4a30", 0, 0.38, 0).cyl(0.185, 0.185, 0.02, "#EBB84E", 0, 0.43, 0).ball(0.185, "#D9A15B", 0, 0.45, 0, 1, 0.62, 1); round(5, 0.09, (x, z) => k.ball(0.014, "#F7F3EA", x, 0.555, z)); }, // hamburger
  (k) => { k.cyl(0.24, 0.12, 0.13, "#BCDADC", 0, 0.28, 0, 24); round(6, 0.13, (x, z, i) => k.box(0.08, 0.06, 0.08, i % 2 ? "#F7F3EA" : "#F0C4B0", x, 0.4, z)); for (const [x, z] of [[-0.03, 0.05], [0.06, -0.04]]) k.add(new THREE.TorusGeometry(0.06, 0.012, 6, 16).rotateX(1.2), "#8E4A7A", x, 0.47, z); k.ball(0.05, "#A6C495", 0.2, 0.42, 0.06, 1, 0.8, 0.6); }, // ceviche
  (k) => { for (const z of [-0.13, 0, 0.13]) { k.bar([-0.32, 0.33, z], [0.32, 0.33, z], 0.012, "#A7A39A", 0.012, 6); for (let i = 0; i < 4; i++) k.ball(0.06, ["#8B4A2B", "#C9604F", "#7a4026", "#8BAE78"][i], -0.18 + i * 0.115, 0.34, z, 0.95, 0.9, 0.9); } }, // barbecue
];
/** A plate on a small table */
function meal(n: number) { const k = new Kit(); k.cyl(0.42, 0.42, 0.04, "#8B6248", 0, 0.2, 0, 28).cyl(0.05, 0.12, 0.2, "#5d3f2c").cyl(0.34, 0.24, 0.045, "#F7F3EA", 0, 0.24, 0, 28); DISH[(n - 1) % 12](k); return k.mesh(true); }
