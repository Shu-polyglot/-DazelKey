import { sfx } from "../audio.ts";
import { byChance, CAT, miniOf, MINIS, WINS, type Cat, type Mini } from "../core/mini.ts";
import { MINI_PAY } from "../core/game.ts";
import { lang, nth, t } from "../i18n.ts";
import { ENGINES, L, type Ctx } from "../mini/engines.ts";
import { h, ic, type Child } from "./dom.ts";
import { btn, modal, sheet } from "./modal.ts";

/* intro -> countdown -> play -> result. The coins are given out by core/game.ts; this only measures how people did. */
export interface Seat { name: string; face: string; color: string }
const COLOR: Record<Cat, string> = { reflex: "#d81f3f", memory: "#7a3fe0", quiz: "#1f6ff0", luck: "#0b8f5a", social: "#c13fc4", drawing: "#d97800", timing: "#0b7f8c" };
/** "12 points", "0.42 s", "off by 0.42 s" */
export const result = (g: Mini, v: number) => (g.unit === "pt" ? t("{n} pt", { n: v }) : g.unit === "ms" ? t("{n} s", { n: (v / 1000).toFixed(2) }) : g.unit === "off" ? t("{n} s off", { n: (v / 1000).toFixed(2) }) : t("{n} off", { n: v }));
const prizes = () => h("p", { class: "fx prizes" }, ...[0, 1, 2].map((i) => h("span", { class: "chip gold" }, `${nth(i + 1)} +${MINI_PAY[i]}`)), h("small", {}, t("Ties get the same, and the next place is skipped.")));
const cpuNote = (g: Mini) => (byChance(g) ? t("Computer travelers play by the same rules and the same chances.") : t("One device, one player at a time: computer travelers get a result from their skill in this kind of game, with some luck."));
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
export async function runMini(root: HTMLElement, id: string, seats: Seat[], head: string, practice = false): Promise<(number | null)[]> {
  const g = miniOf(id), out: (number | null)[] = [];
  for (const [i, who] of seats.entries()) {
    const body = h("div", { class: "mini", style: `--k:${COLOR[g.cat]}` }), m = modal(root, L(g.name), "minibox", body), face = h("div", { class: "seat", style: `--c:${who.color}` }, h("img", { src: who.face, alt: "" }), h("b", {}, who.name), h("span", { class: "score", "aria-live": "off" }));
    const go = await new Promise<boolean>((ok) => { body.replaceChildren(h("p", { class: "kick" }, practice ? t("Practice: no coins") : head), h("h2", {}, L(g.name)), h("p", { class: "rule" }, L(g.rule)), h("p", { class: "fx prizes" }, ...[0, 1, 2].map((k) => h("span", { class: "chip gold" }, `${nth(k + 1)} +${MINI_PAY[k]}`))), seats.length > 1 ? face : "", h("details", {}, h("summary", {}, t("Details")), badge(g), ...facts(g).slice(1).filter((x): x is Node => !!x), practice ? "" : h("p", { class: "note" }, t("Skip = it is played for you at average skill, with the same prizes."))), h("div", { class: "row" }, btn("second", () => ok(false), [practice ? t("Close") : t("Skip")], practice ? { "data-close": true } : {}), btn("main", () => ok(true), [t("Play")]))); body.querySelector<HTMLElement>(".main")!.focus({ preventScroll: true }); });
    if (!go) { out.push(null); m.remove(); continue; }
    const area = h("div", { class: "stagebox" }), score = face.querySelector(".score")!; body.replaceChildren(h("header", {}, h("h2", {}, L(g.name)), face), h("p", { class: "remind" }, L(g.rule)), area);
    for (const n of ["3", "2", "1"]) { area.replaceChildren(h("div", { class: "cd", role: "status" }, n)); sfx.tap(); await wait(600); }
    const raw = await play(g, area, (s) => (score.textContent = s)); out.push(raw); sfx.goal(); body.classList.add("done"); area.append(h("div", { class: "yours", role: "status" }, h("small", {}, t("Your result")), h("strong", {}, result(g, raw))));
    if (practice) { await new Promise<void>((ok) => { area.append(h("div", { class: "row" }, btn("second", ok, [t("Close")], { "data-close": true }), btn("main", () => { ok(); void runMini(root, id, seats, head, true); }, [t("Again")]))); }); } else await wait(1200);
    m.remove(); if (i < seats.length - 1) await wait(100);
  } return out;
}

export interface Row { seat: Seat; raw: number; auto: boolean; rank: number; pay: number; place: number; bonus: number; before: number; after: number }
/** The end of a round on one card: who came where, and the coins each one gets. The parts of the sum open on demand, and then the card stays until it is closed. */
export function miniResult(root: HTMLElement, id: string, round: number, rows: Row[], sec: number): Promise<void> {
  const g = miniOf(id), all = [...rows].sort((a, b) => a.rank - b.rank); return new Promise((ok) => {
    const next = btn("main timed", () => close(), [t("Next round")], { "data-close": true, style: `--s:${sec}s` }), img = (r: Row) => h("img", { src: r.seat.face, alt: "" });
    const table = h("details", {}, h("summary", {}, t("How the coins add up")), h("div", { class: "scroll" }, h("table", { class: "ledger mres" }, h("thead", {}, h("tr", {}, h("th", {}, t("Traveler")), h("th", {}, t("Result")), h("th", {}, t("Mini-game")), h("th", {}, t("Standings payout")), h("th", {}, t("Coins")))), h("tbody", {}, ...all.map((r) => h("tr", { style: `--c:${r.seat.color}` }, h("th", { scope: "row" }, r.seat.name, r.auto ? h("small", {}, ` (${t("auto")})`) : null), h("td", {}, result(g, r.raw)), h("td", {}, h("b", {}, r.pay ? "+" + r.pay : "0"), h("small", {}, nth(r.rank))), h("td", {}, h("b", {}, "+" + r.bonus), h("small", {}, nth(r.place))), h("td", {}, h("b", {}, String(r.after)), h("small", {}, `${r.before} → ${r.after}`))))))), h("p", { class: "note" }, t("Mini-game: prize for the result. Standings: payout for the place in the race.")));
    const m = modal(root, t("Round {n}: result", { n: round }), "minibox roundend", h("p", { class: "kick" }, `${t("Mini-game")}${lang() === "ja" ? "：" : ": "}${L(g.name)}`), h("h2", {}, t("End of round {n}", { n: round })), h("ol", { class: "podium" }, ...all.map((r) => h("li", { style: `--c:${r.seat.color}` }, h("b", {}, nth(r.rank)), img(r), h("span", {}, r.seat.name), h("em", {}, "+" + (r.pay + r.bonus)), h("strong", {}, ic("coin"), String(r.after))))), table, h("div", { class: "row" }, next));
    const close = () => { clearTimeout(timer); if (m.isConnected) { m.remove(); ok(); } }, timer = setTimeout(close, sec * 1000); table.addEventListener("toggle", () => { clearTimeout(timer); next.classList.remove("timed"); });
  });
}

/** All 50 games with their rules, to read or to practice */
export function miniList(root: HTMLElement, seat: Seat) {
  let cat: Cat | null = null; const s = sheet(root, t("Mini-games"), "minis", (b) => {
    b.append(h("p", { class: "note" }, t("One comes up after every round. None comes back before all 50 have been played. {n} of 50 are ready to play.", { n: MINIS.length })), prizes(), h("div", { class: "dests cats" }, ...([null, ...Object.keys(CAT)] as (Cat | null)[]).map((k) => btn("dest", () => { cat = k; s.redraw(); }, [k ? L(CAT[k]) : t("All"), h("small", {}, String(MINIS.filter((m) => !k || m.cat === k).length))], { "aria-pressed": String(cat === k), style: `--m:${k ? COLOR[k] : "#2b2350"}` }))),
      h("div", { class: "gamelist" }, ...MINIS.filter((m) => !cat || m.cat === cat).map((g) => h("details", { "data-mini": g.id }, h("summary", {}, h("b", { class: "no" }, String(g.no)), h("span", {}, L(g.name)), h("i", { class: "chip cat", style: `--k:${COLOR[g.cat]}` }, L(CAT[g.cat])), h("small", {}, t("{n} s", { n: g.sec }))), h("div", { class: "deck" }, h("small", { class: "id" }, `ID: ${g.id}`), ...facts(g), btn("second", () => void runMini(root, g.id, [seat], "", true), [t("Practice")]))))));
  }); return s.m;
}
