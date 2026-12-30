import "@fontsource-variable/grandstander/wght.css";
import "./style.css";
import "./rpg.css";
import * as THREE from "three";
import { START } from "./core/board.ts";
import type { PlayerSetup } from "./core/types.ts";
import { firstLang, lang, t, useLang, type Lang } from "./i18n.ts";
import { lookKey, type Look } from "./avatar.ts";
import { dropPhotos, hero, minis, saved } from "./store.ts";
import { Director, type View } from "./director.ts";
import { LocalSession } from "./session/local.ts";
import { Stage } from "./view/stage.ts";
import { BoardView } from "./view/board.ts";
import { Dice } from "./view/dice.ts";
import { landmark } from "./view/landmarks.ts";
import { FONT } from "./view/look.ts";
import { Tokens } from "./view/tokens.ts";
import { CHARA, limbs, makeTraveler } from "./view/travelers.ts";
import { h } from "./ui/dom.ts";
import { titleScreen } from "./ui/title.ts";

const ui = document.getElementById("ui")!;
const wear = () => { document.documentElement.lang = lang(); document.title = t("HOT SPOT HUNT | A 3D board game across the world"); }; useLang(firstLang(saved.lang(), navigator.languages ?? [navigator.language])); wear(); ui.replaceChildren(h("p", { class: "boot" }, t("Packing the planet…")));
boot().catch((e) => { console.error(e); ui.replaceChildren(h("p", { class: "boot" }, t("The 3D view could not start. Please update your browser or try another device."))); });

async function boot() {
  await Promise.race([Promise.all([document.fonts.load(`800 40px ${FONT}`), document.fonts.load(`900 40px ${FONT}`)]), new Promise((r) => setTimeout(r, 4000))]); await new Promise((r) => setTimeout(r, 30));
  const stage = new Stage(document.getElementById("stage")!), board = new BoardView(stage), tokens = new Tokens(stage), dice = new Dice(stage), store = new Map<string, string>(), once = (k: string, f: () => string) => { let v = store.get(k); if (!v) store.set(k, (v = f())); return v; };
  const faces = CHARA.map((_, i) => { const g = makeTraveler(i); g.rotation.y = 0.3; return photo(stage, [g], 0.8, 0.66); });
  const portrait = (l: Look) => once("face" + lookKey(l), () => shoot(l, "head", 0.3, 224)), shoot = (l: Look, part: "head" | "body", turn: number, N: number) => { const g = makeTraveler(0, l); g.rotation.y = turn; return part === "head" ? photo(stage, [g], 0.8, 0.68, 0.08, N) : photo(stage, [g], 0.53, 1.2, 0.08, N); };
  dropPhotos();
  const view: View = { stage, board, tokens, dice, pic: { faces, sight: (k) => once(k, () => { const g = landmark(k); g.rotation.y = 0.4; return photo(stage, [g], 0.7, 2.15, 0.3, 128); }), portrait, snap: (c, k, l) => once(c + k + (l ? lookKey(l) : ""), () => souvenir(stage, c, k, l)) } };
  const title = () => { dice.hide(); board.target(null); board.signsOn = false; const wide = innerWidth > innerHeight; stage.inset(0, wide ? 0 : innerHeight * 0.12, wide ? 400 : 0, wide ? 0 : 380); stage.cruise(); stage.renderer.domElement.setAttribute("aria-label", t("3D world map. Drag to look around, pinch or scroll to zoom.")); titleScreen(ui, { faces, portrait, shoot, dress: (looks) => tokens.setup([0, 1, 2, 3], [START, START, START, START], looks), sight: view.pic.sight, start: play, setLang }); }, setLang = (l: Lang) => { useLang(l); saved.setLang(l); wear(); board.relabel(); title(); }, play = (p: PlayerSetup[], seed?: number): Director => { const d = new Director(ui, view, new LocalSession(p.map((x, i) => (x.kind === "human" ? { ...x, hero: hero(i) } : x)), minis.recent(), seed), title, () => { play(p.map((x) => ({ ...x, gift: undefined }))); }); if (debug) (window as any).G.director = d; return d; };
  const debug = new URLSearchParams(location.search).has("debug"); if (debug) Object.assign(window, { G: { ...view, play, title } }); title(); stage.cut();
}

const LOW = -60; // far below the map, where the horizon rule of the big camera does not apply
/** Small picture rendered off screen; transparent unless a sky is given */
function photo(stage: Stage, G: THREE.Object3D[], y: number, size: number, tip = 0.08, N = 224, sky?: string) {
  const s = new THREE.Scene(), c = new THREE.PerspectiveCamera(20, 1, 0.1, 60), rt = new THREE.WebGLRenderTarget(N, N, { samples: 4, colorSpace: THREE.SRGBColorSpace }), buf = new Uint8Array(N * N * 4), r = stage.renderer, l = new THREE.DirectionalLight("#fff6e6", 2.6), d = size / 2 / Math.tan(Math.PI / 18), all = new THREE.Group(); all.position.y = LOW; all.add(...G); l.position.set(-2, 3, 4);
  s.add(all, l, new THREE.HemisphereLight("#ffffff", "#ffd9c2", 1.9)); if (sky) s.background = new THREE.Color(sky); c.position.set(0, LOW + y + Math.sin(tip) * d, Math.cos(tip) * d); c.lookAt(0, LOW + y, 0); const old = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, N, N, buf); r.setRenderTarget(null); r.setClearColor(old, a); rt.dispose(); all.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  const o = document.createElement("canvas"); o.width = o.height = N; const x = o.getContext("2d")!, im = x.createImageData(N, N); for (let i = 0; i < N; i++) im.data.set(buf.subarray((N - 1 - i) * N * 4, (N - i) * N * 4), i * N * 4); x.putImageData(im, 0, 0); return o.toDataURL(sky ? "image/jpeg" : "image/png", 0.86);
}
/** The traveler in front of the sight, waving, under a sky that fits the place */
function souvenir(stage: Stage, chara: number, key: string, look?: Look) {
  const l = landmark(key), t = makeTraveler(chara, look), n = [...key].reduce((a, c) => a + c.charCodeAt(0), 0), b = limbs(t), side = n % 2 ? 1 : -1; l.rotation.y = -side * 0.18; l.position.set(side * 0.22, 0, 0); t.position.set(-side * 0.5, -0.12, 1.35); t.scale.setScalar(1.02); t.rotation.y = side * 0.2; b.arms[n % 2].rotation.z = (n % 2 ? 1 : -1) * 2.3; b.elbows[n % 2].rotation.x = -0.5; b.head.rotation.z = side * 0.1;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(14, 40).rotateX(-Math.PI / 2).translate(0, -0.12, 0), new THREE.MeshStandardMaterial({ color: ["#a7dd8b", "#f3d79a", "#9fdcea"][n % 3], roughness: 1 })); return photo(stage, [l, t, ground], 0.72, 2.0, 0.12, 256, ["#8fd0f5", "#ffcfa3", "#c5b5f2", "#a9e2d6"][n % 4]);
}
