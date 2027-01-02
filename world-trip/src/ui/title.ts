import { cpuRange, ROUNDS } from "../core/game.ts";
import type { PlayerSetup } from "../core/types.ts";
import { CHARA } from "../view/travelers.ts";
import { sfx, soundOn, toggle, unlock } from "../audio.ts";
import { lang, t, type Lang } from "../i18n.ts";
import { profile, saved, trip } from "../store.ts";
import { character, plain, PRESETS, type Look } from "../characters.ts";
import type { Booth } from "../view/booth.ts";
import { characterSheet, type Shoot } from "./character.ts";
import { h, ic } from "./dom.ts";
import { help, tutorial } from "./guide.ts";
import type { Session } from "../session/session.ts";
import type { Stage } from "../view/stage.ts";
import { inRoom, island } from "./island.ts";
import { miniList } from "./minigame.ts";
import { btn } from "./modal.ts";
import { cpuLook, worn } from "./names.ts";
import { pict } from "./pict.ts";
import { prop } from "./prop.ts";

export interface Desk { faces: string[]; portrait: (l: Look) => string; shoot: Shoot; booth: (w: number, h: number) => Booth; dress: (who: number[], looks: (Look | undefined)[]) => void; stage: Stage; /** the code of a room from a link */ room: string; start: (p: PlayerSetup[]) => void; sail: (s: Session) => void; title: () => void; resume: () => void; setLang: (l: Lang) => void }
/** The choices stay when the language changes or a trip ends */
const pick = { me: 0, people: 1, cpus: 1 }, bodies = new Map<string, string>();
export const langToggle = (set: (l: Lang) => void) => h("div", { class: "langs", role: "group", "aria-label": "Language / 言語" }, ...([["ja", "日本語"], ["en", "English"]] as [Lang, string][]).map(([l, n]) => h("button", { type: "button", lang: l, "aria-label": n, "aria-pressed": String(lang() === l), onclick: () => { sfx.tap(); if (lang() !== l) set(l); } }, l === "ja" ? "あ" : "A")));

const sound = () => { const b = btn("mute", () => { toggle(); draw(); }, []), draw = () => { b.replaceChildren(ic(soundOn() ? "sound" : "mute")); b.setAttribute("aria-label", t("Sound")); b.setAttribute("aria-pressed", String(soundOn())); }; draw(); return b; };
export function titleScreen(root: HTMLElement, desk: Desk) {
  const { faces, portrait } = desk, order = () => [0, 1, 2, 3].map((i) => (pick.me + i) % 4).slice(0, pick.people + pick.cpus);
  const group = <T,>(name: string, opts: [T, (Node | string)[], string?, boolean?][], get: () => T, set: (v: T) => void, cls = "") => { const g = h("div", { class: "opts " + cls, role: "group", "aria-label": name }), all = opts.map(([v, kids, c, off]) => { const b = h("button", { type: "button", style: c ? `--c:${c}` : undefined, disabled: off, onclick: () => { unlock(); sfx.tap(); set(v); draw(); } }, ...kids); return [v, b] as const; }), draw = () => all.forEach(([v, b]) => b.setAttribute("aria-pressed", String(get() === v))); g.append(...all.map(([, b]) => b)); draw(); return g; };
  const whole = (l: Look | undefined, c: number) => { const k = l ?? PRESETS[c]; let v = bodies.get(k); if (!v) bodies.set(k, (v = desk.shoot(l ?? PRESETS[c], "body", 0.12, 300))); return v; };
  /** People without a name of their own go by their character; two of the same are told apart by their number */
  const called = (i: number, c: number) => { const own = profile(i).name.trim(); if (own || pick.people === 1) return own; const all = order().slice(0, pick.people).map((x, j) => worn(j) ?? PRESETS[x]), me = worn(i) ?? PRESETS[c]; return all.filter((x) => plain(x) === plain(me)).length > 1 ? `P${i + 1}` : t(character(me).name); };
  const start = () => { desk.start(order().map((c, i) => ({ chara: c, kind: i < pick.people ? "human" : "cpu", name: i < pick.people ? called(i, c) : "", you: i === 0 && pick.people === 1 ? true : undefined }))); };
  const go = () => { unlock(); if (saved.seen("tutorial")) start(); else tutorial(root, start); };
  // the four travelers stand side by side in front of the globe: a tap makes one of them the first player. Under each one: who plays it (P1, P2 … or the robot) and the pen for face and name.
  const people = h("div", { class: "people crew", role: "group", "aria-label": t("Traveler") }), sum = h("p", { class: "sr sum", role: "status" }), cpuBox = h("div", {}), lines = () => {
    const [lo, hi] = cpuRange(pick.people); pick.cpus = Math.max(lo, Math.min(hi, pick.cpus)); cpuBox.replaceChildren(group(t("Computer travelers"), [0, 1, 2].map((n) => [n, [String(n)], undefined, n < lo || n > hi] as [number, string[], undefined, boolean]), () => pick.cpus, (v) => { pick.cpus = v; lines(); }));
    sum.replaceChildren(pick.people === 1 ? t("1 person plays against 1 computer traveler.") : pick.cpus ? t("{a} people + {b} computer = {n} travelers", { a: pick.people, b: pick.cpus, n: pick.people + pick.cpus }) : hi ? t("{a} people. Computer travelers are optional.", { a: pick.people }) : t("4 people. That is a full group."));
    const who = order(); desk.dress(who, who.map((c, i) => (i < pick.people ? worn(i) : cpuLook(i, c)))); people.replaceChildren(...CHARA.map((ch, c) => {
      const i = who.indexOf(c), me = i >= 0 && i < pick.people, look = me ? worn(i) : i < 0 ? undefined : cpuLook(i, c), name = me ? called(i, c) || t("You") : t(character(look ?? PRESETS[c]).name), edit = () => characterSheet(root, i, c, desk.shoot, desk.booth, lines);
      return h("div", { class: `person ${i < 0 ? "away" : me ? "mine" : "cpu"}`, style: `--c:${ch.color}` }, h("button", { type: "button", class: "figure", "aria-label": `${name}${me ? `, P${i + 1}` : i < 0 ? "" : ", CPU"}`, "aria-pressed": String(c === pick.me), onclick: () => { unlock(); sfx.tap(); if (c === pick.me) edit(); else { pick.me = c; lines(); } } }, h("img", { src: whole(look, c), alt: "" })),
        me ? btn("tag edit", edit, [h("b", {}, `P${i + 1}`), ic("pen")], { "aria-label": `${t("Character of player {n}", { n: i + 1 })}. ${t("Name of player {n}", { n: i + 1 })}` }) : h("span", { class: "tag" }, i < 0 ? "" : ic("robot"))); })); };
  const rooms = (code = "") => island({ root, stage: desk.stage, portrait, look: worn(0) ?? PRESETS[pick.me], sail: desk.sail, title: desk.title }, code);
  lines(); const on = trip.load(), link = (id: string, name: string, g: string, f: () => void, n = "") => btn("cell", f, [prop(g), h("span", {}, t(name) + n)], { "data-link": id });
  root.replaceChildren(h("main", { class: "title" }, h("h1", { "aria-label": "Hot Spot Hunt. " + t("Flip a card, travel the world, collect photos!") }, ...["HOT SPOT", "HUNT"].map((w) => h("span", { class: "w", "data-w": w, "aria-hidden": "true" }, w)), h("span", { class: "loop" }, pict(t("Flip a card, travel the world, collect photos!"), "#g:card", ">", "#globe", ">", "#camera", ">", "#trophy"))),
    h("div", { class: "corner" }, langToggle(desk.setLang), sound()),
    h("div", { class: "deck" }, people,
      h("div", { class: "duo" }, h("p", { class: "lab", title: t("People") }, ic("person")), group(t("People"), [1, 2, 3, 4].map((n) => [n, [String(n)]] as [number, string[]]), () => pick.people, (v) => { pick.people = v; if (v > 1) pick.cpus = 0; lines(); }), h("p", { class: "lab", title: t("Computer") }, ic("robot")), cpuBox), sum,
      on ? btn("main resume", () => { unlock(); sfx.goal(); desk.resume(); }, [ic("play"), t("Continue"), h("small", {}, `${on.round}/${ROUNDS}`)], { "aria-label": `${t("Continue the trip")}. ${trip.changed() ? t("Now with {n} travelers", { n: on.players.length }) : t("Round {n}", { n: on.round })}` }) : null,
      h("button", { class: (on ? "second" : "main") + " go", type: "button", "aria-label": t(on ? "Start a new trip" : "Start the trip"), onclick: go }, ic("plane"), t(on ? "New trip" : "Start")),
      btn("second together", () => { unlock(); rooms(); }, [ic("person"), ic("person"), t("Play together")]),
      h("details", { class: "extra" }, h("summary", { "aria-label": t("Rules and more") }, prop("ask"), prop("die5")), h("div", { class: "cells two" }, link("help", "Rules", "ask", () => help(root)), link("minis", "Games", "die5", () => miniList(root, () => [0, 1, 2, 3].map((i) => { const c = (pick.me + i) % 4, l = i ? cpuLook(i, c) : worn(0); return { name: i ? t(character(l ?? PRESETS[c]).name) : profile(0).name || t("You"), face: l ? portrait(l) : faces[c], color: CHARA[c].color, chara: c, look: l, human: i === 0 }; }))))))));
  if (desk.room) { const code = desk.room; desk.room = ""; rooms(code); } else if (inRoom()) rooms();
}
