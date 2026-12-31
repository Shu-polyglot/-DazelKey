import { sfx } from "../audio.ts";
import { byChance, CAT, miniOf, MINIS, WINS, type Cat, type Mini } from "../core/mini.ts";
import { MINI_PAY } from "../core/game.ts";
import { nth, t } from "../i18n.ts";
import { ENGINES, L, type Ctx } from "../mini/engines.ts";
import { h, ic, type Child } from "./dom.ts";
import { btn, modal, sheet } from "./modal.ts";

/* intro -> countdown -> play -> result. The coins are given out by core/game.ts; this only measures how people did. */
export interface Seat { name: string; face: string; color: string }
const COLOR: Record<Cat, string> = { reflex: "#d81f3f", memory: "#7a3fe0", quiz: "#1f6ff0", luck: "#0b8f5a", social: "#c13fc4", drawing: "#d97800", timing: "#0b7f8c" };
/** "12 points", "0.42 s", "off by 0.42 s" */
export const result = (g: Mini, v: number) => (g.unit === "pt" ? t("{n} pt", { n: v }) : g.unit === "ms" ? t("{n} s", { n: (v / 1000).toFixed(2) }) : g.unit === "off" ? t("{n} s off", { n: (v / 1000).toFixed(2) }) : t("{n} off", { n: v }));
const prizes = (seats = 4) => h("p", { class: "fx prizes" }, ...MINI_PAY.slice(0, seats).map((n, i) => h("span", { class: "chip gold" }, `${nth(i + 1)} +${n}`)), h("small", {}, t("Ties get the same, and the next place is skipped.")));
const cpuNote = (g: Mini) => (byChance(g) ? t("Computer travelers play by the same rules and the same chances.") : t("One device, one player at a time: computer travelers get a result from their skill in this kind of game, with some luck."));
/** What the hand has to do, for each kind of game. Everything works with one thumb, a mouse or the keyboard. */
const HANDS: Record<Mini["engine"], [string, string]> = { redlight: ["Hold the big button, let go to stop", "大きなボタンを押しつづける。はなすと止まる"], signal: ["Tap the panel", "パネルをタップ"], targets: ["Tap the dots", "丸をタップ"], quiz: ["Tap an answer", "答えをタップ"], dodge: ["Press the left and right buttons", "左右のボタンを押す"], order: ["Tap the numbers", "数字をタップ"], gonogo: ["Tap the button, or let it be", "ボタンを押す・押さない"], cells: ["Tap the squares", "マスをタップ"], changed: ["Tap the picture that changed", "変わった絵をタップ"], recall: ["Type on the number keys", "数字キーをタップ"], sequence: ["Tap the pads", "パネルをタップ"], where: ["Tap the right place", "場所をタップ"], slider: ["Drag the slider, then confirm", "スライダーを動かして決定"], scramble: ["Tap the letters", "文字をタップ"], picks: ["Tap your choice", "えらんでタップ"], bomb: ["Tap a tile, or stop", "タイルをタップ、またはやめる"], dice: ["Roll, then keep or roll again", "振って、決定か振り直し"], draw: ["Draw with a finger", "指でえがく"], pixel: ["Tap the squares", "マスをタップ"], clock: ["Tap at the right moment", "ちょうどのタイミングでタップ"], bar: ["Tap at the right moment", "ちょうどのタイミングでタップ"], hunt: ["Tap a number", "数字をタップ"], shells: ["Follow with your eyes, then tap", "目で追って、タップ"], race: ["Watch, then tap your racer", "よく見て、選手をタップ"], boxes: ["Keep it, or open the next box", "もらうか、次の箱を開ける"] };
const card = (g: Mini, seats: number): Child[] => ([["star", t("Goal"), L(g.rule)], ["walk", t("Controls"), L(HANDS[g.engine])], ["ranks", t("To win"), L(WINS[g.unit])]] as const).map(([i, a, b]) => h("p", { class: "ruleline" }, h("i", { class: "g" }, ic(i)), h("b", {}, a), h("span", {}, b)) as Child).concat(prizes(seats));
const bubble = (text: string) => h("div", { class: "tip" }, h("i", { class: "host", "aria-hidden": "true" }), h("p", {}, text));
const facts = (g: Mini): Child[] => [h("p", { class: "rule" }, L(g.rule)), h("p", { class: "wins" }, ic("ranks"), L(WINS[g.unit])), prizes(), h("p", { class: "note" }, cpuNote(g))];
const badge = (g: Mini) => h("p", { class: "fx tags" }, h("span", { class: "chip cat", style: `--k:${COLOR[g.cat]}` }, L(CAT[g.cat])), h("span", { class: "chip" }, t("up to {n} s", { n: g.sec })), h("span", { class: "chip" }, `No. ${g.no} / ${MINIS.length}`));

/** Runs one game in a box and returns the raw result */
export function play(g: Mini, box: HTMLElement, info: (s: string) => void): Promise<number> {
  return new Promise((done) => {
    const t0 = performance.now(), T = new Set<number>(), loops: ((ms: number) => void)[] = [], clean: (() => void)[] = [], bar = h("i"), clock = h("div", { class: "time", "aria-hidden": "true" }, bar), area = h("div", { class: "area e-" + g.engine }); let over = false, late = () => 0, raf = 0; box.replaceChildren(clock, area); const now = () => performance.now() - t0;
    const end = (raw: number) => { if (over) return; over = true; cancelAnimationFrame(raf); T.forEach((x) => clearTimeout(x)); clean.forEach((f) => f()); area.inert = true; done(Math.max(0, Math.min(99999, Math.round(raw)))); };
    const c: Ctx = { g, box: area, now, every: (f) => loops.push(f), after: (ms, f) => { const id = window.setTimeout(() => { T.delete(id); if (!over) f(); }, ms); T.add(id); }, end, timeout: (f) => (late = f), info, cleanup: (f) => clean.push(f) };
    ENGINES[g.engine](c); const loop = () => { if (over) return; const ms = now(); if (ms >= g.sec * 1000) { end(late()); return; } bar.style.transform = `scaleX(${1 - ms / (g.sec * 1000)})`; loops.forEach((f) => !over && f(ms)); if (!over) raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
  });
}
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** One person after the other. null = skipped, so it is played automatically. practice = no coins. */
export async function runMini(root: HTMLElement, id: string, seats: Seat[], head: string, practice = false, total = 4): Promise<(number | null)[]> {
  const g = miniOf(id), out: (number | null)[] = [], many = seats.length > 1;
  for (const [i, who] of seats.entries()) {
    const body = h("div", { class: "mini", style: `--k:${COLOR[g.cat]};--c:${who.color}` }), m = modal(root, L(g.name), "minibox", body), face = h("div", { class: "seat", style: `--c:${who.color}` }, h("img", { src: who.face, alt: "" }), h("b", {}, who.name), h("span", { class: "score", "aria-live": "off" })); m.classList.add("ministage"); m.style.setProperty("--c", who.color);
    // one device for everybody: a page in the colour of the next person, before the rules can be seen
    if (many) await new Promise<void>((ok) => { body.replaceChildren(h("div", { class: "handover" }, h("img", { src: who.face, alt: "" }), h("h2", {}, who.name), bubble(t("Your turn in the mini-game. Hand the device to {n}.", { n: who.name })), h("small", {}, `${i + 1} / ${seats.length}`), btn("main", ok, [t("I'm ready")]))); body.querySelector<HTMLElement>(".main")!.focus({ preventScroll: true }); });
    const go = await new Promise<boolean>((ok) => { body.replaceChildren(h("p", { class: "kick" }, practice ? t("Practice: no coins") : head), h("h2", { class: "plank" }, L(g.name)), bubble(practice ? t("Try it as often as you like.") : i ? t("Same game, same rules. Can you beat the others?") : t("Read the card. When you are ready, press Play.")), h("div", { class: "rulecard" }, ...card(g, total).filter((x): x is Node => !!x)), many ? face : "", h("details", {}, h("summary", {}, t("Details")), badge(g), h("p", { class: "note" }, cpuNote(g)), practice ? "" : h("p", { class: "note" }, t("Skip = it is played for you at average skill, with the same prizes."))), h("div", { class: "row" }, btn("second", () => ok(false), [practice ? t("Close") : t("Skip")], practice ? { "data-close": true } : {}), btn("main", () => ok(true), [t("Play")]))); body.querySelector<HTMLElement>(".main")!.focus({ preventScroll: true }); });
    if (!go) { out.push(null); m.remove(); continue; }
    const area = h("div", { class: "stagebox" }), score = face.querySelector(".score")!; body.replaceChildren(h("header", {}, h("h2", {}, L(g.name)), face), h("p", { class: "remind" }, L(g.rule)), area);
    for (const n of ["3", "2", "1", "GO!"]) { area.replaceChildren(h("div", { class: "cd" + (n === "GO!" ? " gocd" : ""), role: "status" }, n)); if (n === "GO!") sfx.go(); else sfx.count(); await wait(n === "GO!" ? 500 : 700); }
    const raw = await play(g, area, (s) => (score.textContent = s)), mid = typeof g.cpu === "function" ? null : (g.cpu[0] + g.cpu[1]) / 2, fine = mid === null ? raw > 0 : g.better === "high" ? raw >= mid : raw <= mid; out.push(raw); (fine ? sfx.good : sfx.lose)(); body.classList.add("done"); area.append(h("div", { class: "yours", role: "status" }, h("small", {}, t("Your result")), h("strong", {}, result(g, raw))));
    if (practice) { await new Promise<void>((ok) => { area.append(h("div", { class: "row" }, btn("second", ok, [t("Close")], { "data-close": true }), btn("main", () => { ok(); void runMini(root, id, seats, head, true); }, [t("Again")]))); }); } else await wait(1800);
    m.remove(); if (i < seats.length - 1) await wait(100);
  } return out;
}

/** All 50 games with their rules, to read or to practice */
export function miniList(root: HTMLElement, seat: Seat) {
  let cat: Cat | null = null; const s = sheet(root, t("Mini-games"), "minis", (b) => {
    b.append(h("p", { class: "note" }, t("Every round starts with one. None comes back before all 50 have been played. {n} of 50 are ready to play.", { n: MINIS.length })), prizes(), h("div", { class: "dests cats" }, ...([null, ...Object.keys(CAT)] as (Cat | null)[]).map((k) => btn("dest", () => { cat = k; s.redraw(); }, [k ? L(CAT[k]) : t("All"), h("small", {}, String(MINIS.filter((m) => !k || m.cat === k).length))], { "aria-pressed": String(cat === k), style: `--m:${k ? COLOR[k] : "#2b2350"}` }))),
      h("div", { class: "gamelist" }, ...MINIS.filter((m) => !cat || m.cat === cat).map((g) => h("details", { "data-mini": g.id }, h("summary", {}, h("b", { class: "no" }, String(g.no)), h("span", {}, L(g.name)), h("i", { class: "chip cat", style: `--k:${COLOR[g.cat]}` }, L(CAT[g.cat])), h("small", {}, t("{n} s", { n: g.sec }))), h("div", { class: "deck" }, h("small", { class: "id" }, `ID: ${g.id}`), ...facts(g), h("p", { class: "note" }, L(HANDS[g.engine])), btn("second", () => void runMini(root, g.id, [seat], "", true), [t("Practice")]))))));
  }); return s.m;
}
