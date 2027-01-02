import "@fontsource/mochiy-pop-one/index.css";
import "@fontsource-variable/manrope/wght.css";
import "@fontsource-variable/noto-sans-jp/wght.css";
import "./style.css";
import "./rpg.css";
import "./poster.css";
import "./craft.css";
import "./cut.css";
import "./platform.css";
import "./potato.css";
import { fetchSounds, audioLog, level, setMusic } from "./audio.ts";
import { runMini, setArena } from "./ui/minigame.ts";
import { poster as platformPoster } from "./platform/poster.ts";
import { poster as potatoPoster } from "./potato/poster.ts";
import { MINIS } from "./core/mini.ts";
import { chooseAction } from "./core/ai.ts";
import { placeId, START } from "./core/board.ts";
import { PLACES } from "./core/world.ts";
import type { GameState, PlayerSetup } from "./core/types.ts";
import { firstLang, lang, nth, t, useLang, type Lang } from "./i18n.ts";
import { CHARACTERS, PRESETS, type Look } from "./characters.ts";
import { JA } from "./ja.ts";
import { album, dropAvatars, minis, saved, trip } from "./store.ts";
import { Director, type View } from "./director.ts";
import { LocalSession } from "./session/local.ts";
import type { Session } from "./session/session.ts";
import { Stage } from "./view/stage.ts";
import { BoardView, sightAt } from "./view/board.ts";
import { SUNNY } from "./view/paint.ts";
import { CARDS, css, fine, host, loadPaper, openStudio, podium, shoot, skins } from "./view/studio.ts";
import { bakeProp } from "./view/props.ts";
import { openShow } from "./view/show.ts";
import { setStudio } from "./ui/prop.ts";
import { souvenir } from "./view/souvenir.ts";
import { landmark, loadModels, picture } from "./view/models.ts";
import { loadClouds } from "./view/sky.ts";
import { hasPlate, loadPlates } from "./view/souvenir.ts";
import dDay from "./art/d-day.webp";
import dGold from "./art/d-gold.webp";
import dMini from "./art/d-mini.webp";
import dBad from "./art/d-bad.webp";
import dTour from "./art/d-tour.webp";
import { FONT } from "./view/look.ts";
import { Tokens } from "./view/tokens.ts";
import { CHARA, makeTraveler } from "./view/travelers.ts";
import { sizeOf } from "./view/figure.ts";
import { openBooth } from "./view/booth.ts";
import { h } from "./ui/dom.ts";
import { curtain } from "./ui/curtain.ts";
import { invited } from "./ui/island.ts";
import { titleScreen } from "./ui/title.ts";

const ui = document.getElementById("ui")!;
const wear = () => { document.documentElement.lang = lang(); document.title = t("HOT SPOT HUNT | A 3D board game across the world"); }; useLang(firstLang(saved.lang(), navigator.languages ?? [navigator.language])); wear();
/** The first picture (index.html) is on screen before any of this runs. Every finished job is one dot of its route and one piece of its globe. */
const load = document.getElementById("load"); let jobs = 1; const breath = () => new Promise<void>((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); requestAnimationFrame(() => c.port2.postMessage(0)); setTimeout(r, 120); }), done = () => { load?.setAttribute("data-step", String(++jobs)); return breath(); };
boot().catch((e) => { console.error(e); load?.remove(); ui.replaceChildren(h("p", { class: "boot" }, t("The 3D view could not start. Please update your browser or try another device."))); });

async function boot() {
  const letters = PLACES.map((p) => p.name + (JA[p.name] ?? "")).join("") + (JA["HOT SPOT"] ?? "") + "HOT SPOT0123456789";
  const fonts = Promise.race([Promise.all([document.fonts.load(`400 40px ${FONT}`, letters), document.fonts.load(`400 16px ${FONT}`, letters)]), new Promise((r) => setTimeout(r, 4000))]); await done(); // 2: the program is here
  for (const [k, u] of Object.entries({ day: dDay, gold: dGold, mini: dMini, bad: dBad, studio: dTour })) css("--d-" + k, u); const art = Promise.all([loadModels(), loadPaper()]); void loadClouds(); await art;
  const stage = new Stage(document.getElementById("stage")!); openStudio(stage); await done(); // 3: the globe
  skins(); await done(); await fonts; await done(); // 5: wood, paper, letters
  // what is needed later is made while the title is already on screen, one piece at a time
  const later: (() => void)[] = [host, ...CARDS].map((f) => () => { fine(f); }), rest = () => { while (later.length) later.shift()!(); }; setStudio(bakeProp);
  const board = new BoardView(stage), tokens = new Tokens(stage), store = new Map<string, string>(), once = (k: string, f: () => string) => { let v = store.get(k); if (!v) store.set(k, (v = fine(f))); return v; }; await done(); // 6: the towns
  const faces: string[] = []; CHARA.forEach((_, i) => { const make = () => once("chara" + i, () => { return figure(PRESETS[i], "head", 0.3, 224); }); Object.defineProperty(faces, i, { get: make, enumerable: true }); later.push(() => { make(); }); }); // the title shows whole figures, so the heads can wait
  const portrait = (l: Look) => once("face" + l, () => figure(l, "head", 0.3, 224)), figure = (l: Look, part: "head" | "body", turn: number, N: number) => { const g = makeTraveler(0, l); g.rotation.y = turn; const z = sizeOf(g), H = Math.max(0.6, z.head - z.low + 0.04, Math.min(1.1, z.half * 1.9)), B = Math.max(1.2, z.top + 0.13, z.wide * 2 + 0.1); return part === "head" ? shoot([g], { w: N, y: z.low + H / 2, size: H, tip: 0.08, lens: 20 }) : shoot([g], { w: N, y: B / 2 - 0.07, size: B, tip: 0.08, lens: 20 }); };
  const poster = (id: string) => once("poster" + id, () => (id === "hot_potato" ? potatoPoster : platformPoster)(stage, CHARA.map((c, i) => ({ chara: i, color: c.color })))); setArena(stage, poster); for (const g of MINIS) later.push(() => { poster(g.id); });
  await done(); dropAvatars(); // 7: the travelers
  const view: View = { stage, board, tokens, show: (who) => openShow(stage, fine(() => who.map((w) => ({ ...w, body: makeTraveler(w.chara, w.look), color: CHARA[w.chara].color, place: nth(w.rank) })))), pic: { faces, sight: (k) => once(k, () => { const g = landmark(PLACES.find((p) => p.key === k)!.toy); g.rotation.y = 0.4; return shoot([g], { w: 256, y: 0.7, size: 2.15, tip: 0.3, lens: 20 }); }), goods: (id) => once("goods" + id, () => souvenir(null, id)), portrait, podium: (who, ranks) => fine(() => podium(who.map((w) => makeTraveler(w.chara, w.look)), ranks, who.map((w) => CHARA[w.chara].color))), snap: (c, k, l) => { const id = c + k + (l ?? ""), old = album.get(id); if (old) return old; if (!hasPlate(k)) return souvenir(c, k, l); return once(id, () => { const p = souvenir(c, k, l); album.keep(id, p); return p; }); } } };
  const invitation = [invited()]; let d0 = false, now: Director | null = null; const title = () => { now?.stop(); now = null; setMusic("title"); board.signsOn = false; const wide = innerWidth > innerHeight; stage.sunny = true; if (!d0) { d0 = true; SUNNY.value = 1; } stage.inset(0, innerHeight * (wide ? 0.13 : 0.17), 0, wide ? innerHeight * 0.24 : innerHeight * 0.4); stage.cruise({ view: wide ? 15.4 : 14.6, pitch: 1.2, sink: 1 }); stage.renderer.domElement.setAttribute("aria-label", t("3D globe. Drag to look around, pinch or scroll to zoom.")); titleScreen(ui, { stage, room: invitation.splice(0)[0] ?? "", faces, portrait, shoot: figure, booth: openBooth, dress: (who, looks) => tokens.setup(who, who.map(() => START), looks), start: play, sail, title, resume: () => { const s = trip.load(); if (s) play(s); }, setLang }); }, setLang = (l: Lang) => { useLang(l); saved.setLang(l); wear(); board.relabel(); title(); }, play = (p: PlayerSetup[] | GameState, seed?: number): Director => { rest(); stage.sunny = false; const again = Array.isArray(p) ? p : p.players.map(({ name, chara, kind, you }) => ({ name, chara, kind, you })), d = new Director(ui, view, new LocalSession(p, minis.recent(), seed), title, () => { play(again); }); if (debug) (window as any).G.director = d; return d; },
    /** a trip with friends; the room is still there when it is over */
    sail = (s: Session) => { rest(); stage.sunny = false; now?.stop(); now = new Director(ui, view, s, title, title); if (debug) (window as any).G.director = now; };
  const debug = new URLSearchParams(location.search).has("debug"); if (debug) Object.assign(window, { G: { at: sightAt, placeId, runMini, audio: { log: audioLog, level }, ...view, play, title, curtain, figure, PRESETS, CHARACTERS, advise: chooseAction } }); stage.hidden = () => curtain.covers || !!ui.querySelector(".ava"); title(); stage.cut(); await done(); load?.classList.add("bye"); setTimeout(() => load?.remove(), 900); performance.mark("title"); void loadPlates(); void fetchSounds(); for (const u of [dDay, dGold, dMini, dBad, dTour]) void picture(u).catch(() => {}); const more = () => { const f = later.shift(); if (!f) return; f(); setTimeout(more, 90); }; setTimeout(more, 1100);
}

/** The sheen of the cards follows the pointer, or the way the phone is tilted */
const sheen = (x: number, y: number) => { ui.style.setProperty("--gx", x.toFixed(2)); ui.style.setProperty("--gy", y.toFixed(2)); }; let shone = 0;
addEventListener("pointermove", (e) => { if (e.timeStamp - shone < 50) return; shone = e.timeStamp; sheen((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });
addEventListener("deviceorientation", (e) => { if (e.gamma === null || e.beta === null || e.timeStamp - shone < 50) return; shone = e.timeStamp; sheen(Math.max(-1, Math.min(1, e.gamma / 28)), Math.max(-1, Math.min(1, (e.beta - 45) / 28))); }, { passive: true });
