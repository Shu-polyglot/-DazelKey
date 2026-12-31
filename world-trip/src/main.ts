import "@fontsource-variable/manrope/wght.css";
import "@fontsource-variable/noto-sans-jp/wght.css";
import "./style.css";
import "./rpg.css";
import "./poster.css";
import "./craft.css";
import { audioLog, level, setMusic } from "./audio.ts";
import { runMini } from "./ui/minigame.ts";
import { chooseAction } from "./core/ai.ts";
import { START } from "./core/board.ts";
import { PLACES } from "./core/world.ts";
import type { GameState, PlayerSetup } from "./core/types.ts";
import { firstLang, lang, t, useLang, type Lang } from "./i18n.ts";
import { lookKey, type Look } from "./avatar.ts";
import { JA } from "./ja.ts";
import { dropPhotos, minis, saved, trip } from "./store.ts";
import { Director, type View } from "./director.ts";
import { LocalSession } from "./session/local.ts";
import { Stage } from "./view/stage.ts";
import { BoardView } from "./view/board.ts";
import { backdrops, cards, fine, host, openStudio, podium, shoot, skins } from "./view/studio.ts";
import { souvenir } from "./view/souvenir.ts";
import { landmark } from "./view/landmarks.ts";
import { FONT } from "./view/look.ts";
import { Tokens } from "./view/tokens.ts";
import { CHARA, makeTraveler } from "./view/travelers.ts";
import { h } from "./ui/dom.ts";
import { curtain } from "./ui/curtain.ts";
import { titleScreen } from "./ui/title.ts";

const ui = document.getElementById("ui")!;
const wear = () => { document.documentElement.lang = lang(); document.title = t("HOT SPOT HUNT | A 3D board game across the world"); }; useLang(firstLang(saved.lang(), navigator.languages ?? [navigator.language])); wear(); ui.replaceChildren(h("p", { class: "boot" }, t("Packing the planet…")));
boot().catch((e) => { console.error(e); ui.replaceChildren(h("p", { class: "boot" }, t("The 3D view could not start. Please update your browser or try another device."))); });

async function boot() {
  const letters = PLACES.map((p) => p.name + (JA[p.name] ?? "")).join("") + (JA["HOT SPOT"] ?? "") + "HOT SPOT0123456789";
  await Promise.race([Promise.all([document.fonts.load(`900 40px ${FONT}`, letters), document.fonts.load(`700 16px ${FONT}`, letters)]), new Promise((r) => setTimeout(r, 4000))]); await new Promise((r) => setTimeout(r, 30));
  const stage = new Stage(document.getElementById("stage")!); openStudio(stage); const t0 = performance.now(); skins(); cards(); fine(() => { host(); backdrops(["japan", "france", "spain", "china"].map((k) => { const g = landmark((PLACES.find((p) => p.key === k) ?? PLACES[1]).toy); g.rotation.y = 0.35; return g; })); }); console.info("studio", Math.round(performance.now() - t0), "ms"); const board = new BoardView(stage), tokens = new Tokens(stage), store = new Map<string, string>(), once = (k: string, f: () => string) => { let v = store.get(k); if (!v) store.set(k, (v = fine(f))); return v; };
  const faces = fine(() => CHARA.map((_, i) => { const g = makeTraveler(i); g.rotation.y = 0.3; return shoot([g], { w: 224, y: 0.8, size: 0.66, tip: 0.08, lens: 20 }); }));
  const portrait = (l: Look) => once("face" + lookKey(l), () => figure(l, "head", 0.3, 224)), figure = (l: Look, part: "head" | "body", turn: number, N: number) => { const g = makeTraveler(0, l); g.rotation.y = turn; return part === "head" ? shoot([g], { w: N, y: 0.8, size: 0.68, tip: 0.08, lens: 20 }) : shoot([g], { w: N, y: 0.53, size: 1.2, tip: 0.08, lens: 20 }); };
  dropPhotos();
  const view: View = { stage, board, tokens, pic: { faces, sight: (k) => once(k, () => { const g = landmark(PLACES.find((p) => p.key === k)!.toy); g.rotation.y = 0.4; return shoot([g], { w: 256, y: 0.7, size: 2.15, tip: 0.3, lens: 20 }); }), goods: (id) => once("goods" + id, () => souvenir(null, id)), portrait, podium: (who, ranks) => fine(() => podium(who.map((w) => makeTraveler(w.chara, w.look)), ranks, who.map((w) => CHARA[w.chara].color))), snap: (c, k, l) => once(c + k + (l ? lookKey(l) : ""), () => souvenir(c, k, l)) } };
  const title = () => { setMusic("title"); board.signsOn = false; const wide = innerWidth > innerHeight; stage.inset(0, wide ? innerHeight * 0.3 : innerHeight * 0.24, wide ? 380 : 0, wide ? 0 : 330); stage.cruise({ view: wide ? 9.5 : 10.5, pitch: 0.92, sink: 0.35 }); stage.renderer.domElement.setAttribute("aria-label", t("3D globe. Drag to look around, pinch or scroll to zoom.")); titleScreen(ui, { faces, portrait, shoot: figure, dress: (who, looks) => tokens.setup(who, who.map(() => START), looks), sight: view.pic.sight, start: play, resume: () => { const s = trip.load(); if (s) play(s); }, setLang }); }, setLang = (l: Lang) => { useLang(l); saved.setLang(l); wear(); board.relabel(); title(); }, play = (p: PlayerSetup[] | GameState, seed?: number): Director => { const again = Array.isArray(p) ? p : p.players.map(({ name, chara, kind, you }) => ({ name, chara, kind, you })), d = new Director(ui, view, new LocalSession(p, minis.recent(), seed), title, () => { play(again); }); if (debug) (window as any).G.director = d; return d; };
  const debug = new URLSearchParams(location.search).has("debug"); if (debug) Object.assign(window, { G: { runMini, audio: { log: audioLog, level }, ...view, play, title, curtain, advise: chooseAction } }); stage.hidden = () => curtain.covers; title(); stage.cut();
}

