import { cpuRange } from "../core/game.ts";
import type { PlayerSetup } from "../core/types.ts";
import { CHARA } from "../view/travelers.ts";
import { sfx, soundOn, toggle, unlock } from "../audio.ts";
import { lang, t, type Lang } from "../i18n.ts";
import { daily, NAME_MAX, passport, profile, saved, setProfile, trip } from "../store.ts";
import { PLACES } from "../core/world.ts";
import type { Look } from "../avatar.ts";
import { avatarSheet, type Shoot } from "./avatar.ts";
import { h, ic } from "./dom.ts";
import { help, tutorial } from "./guide.ts";
import { miniList } from "./minigame.ts";
import { btn } from "./modal.ts";
import { placeName, worn } from "./names.ts";
import { dailySheet, passportSheet, recordsSheet } from "./panels.ts";

export interface Desk { faces: string[]; portrait: (l: Look) => string; shoot: Shoot; dress: (who: number[], looks: (Look | undefined)[]) => void; sight: (key: string) => string; start: (p: PlayerSetup[]) => void; resume: () => void; setLang: (l: Lang) => void }
/** The choices stay when the language changes or a trip ends */
const pick = { me: 0, people: 1, cpus: 1 };
export const langToggle = (set: (l: Lang) => void) => h("div", { class: "langs", role: "group", "aria-label": "Language / 言語" }, ...([["ja", "日本語"], ["en", "English"]] as [Lang, string][]).map(([l, n]) => h("button", { type: "button", lang: l, "aria-pressed": String(lang() === l), onclick: () => { sfx.tap(); if (lang() !== l) set(l); } }, n)));

const sound = () => { const b = btn("mute", () => { toggle(); draw(); }, []), draw = () => { b.replaceChildren(t("Sound") + " " + t(soundOn() ? "On" : "Off")); b.setAttribute("aria-pressed", String(soundOn())); }; draw(); return b; };
export function titleScreen(root: HTMLElement, desk: Desk) {
  const { faces, sight, portrait } = desk, faceOf = (i: number, c: number) => { const l = worn(i); return l ? portrait(l) : faces[c]; }, order = () => [0, 1, 2, 3].map((i) => (pick.me + i) % 4).slice(0, pick.people + pick.cpus), top = root.querySelector(".panel")?.scrollTop ?? 0;
  const group = <T,>(name: string, opts: [T, (Node | string)[], string?, boolean?][], get: () => T, set: (v: T) => void, cls = "") => { const g = h("div", { class: "opts " + cls, role: "group", "aria-label": name }), all = opts.map(([v, kids, c, off]) => { const b = h("button", { type: "button", style: c ? `--c:${c}` : undefined, disabled: off, onclick: () => { unlock(); sfx.tap(); set(v); draw(); } }, ...kids); return [v, b] as const; }), draw = () => all.forEach(([v, b]) => b.setAttribute("aria-pressed", String(get() === v))); g.append(...all.map(([, b]) => b)); draw(); return g; };
  const start = () => { sfx.goal(); desk.start(order().map((c, i) => ({ chara: c, kind: i < pick.people ? "human" : "cpu", name: i < pick.people ? profile(i).name.trim() : "", you: i === 0 && pick.people === 1 ? true : undefined }))); };
  const go = () => { unlock(); if (saved.seen("tutorial")) start(); else tutorial(root, start); };
  // one travel ticket per seat: avatar and name; computer travelers have one too. The figures on the globe wear the same looks.
  const people = h("div", { class: "people" }), sum = h("p", { class: "sum", role: "status" }), cpuBox = h("div", {}), lines = () => {
    const [lo, hi] = cpuRange(pick.people); pick.cpus = Math.max(lo, Math.min(hi, pick.cpus)); cpuBox.replaceChildren(group(t("Computer travelers"), [0, 1, 2].map((n) => [n, [String(n)], undefined, n < lo || n > hi] as [number, string[], undefined, boolean]), () => pick.cpus, (v) => { pick.cpus = v; lines(); }));
    sum.replaceChildren(pick.people === 1 ? t("1 person plays against 1 computer traveler.") : pick.cpus ? t("{a} people + {b} computer = {n} travelers", { a: pick.people, b: pick.cpus, n: pick.people + pick.cpus }) : hi ? t("{a} people. Computer travelers are optional.", { a: pick.people }) : t("4 people. That is a full group."));
    const who = order(); desk.dress(who, who.map((_, i) => (i < pick.people ? worn(i) : undefined))); people.replaceChildren(...who.map((c, i) => {
      if (i >= pick.people) return h("div", { class: "person cpu", style: `--c:${CHARA[c].color}` }, h("span", { class: "pic" }, h("img", { src: faces[c], alt: "" })), h("b", {}, "CPU"), h("span", { class: "nm" }, t(CHARA[c].name)));
      const p = profile(i), base = pick.people === 1 ? t("You") : t(CHARA[c].name), input = h("input", { type: "text", maxlength: NAME_MAX, value: p.name, placeholder: t("left empty: {n}", { n: base }), "aria-label": t("Name of player {n}", { n: i + 1 }), autocomplete: "off", enterkeyhint: "done" }) as HTMLInputElement; input.addEventListener("input", () => setProfile(i, { name: input.value })); input.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") input.blur(); });
      const edit = () => avatarSheet(root, i, c, desk.shoot, lines); return h("div", { class: "person", style: `--c:${CHARA[c].color}` }, btn("pic", edit, [h("img", { src: faceOf(i, c), alt: "" })], { "aria-label": t("Avatar of player {n}", { n: i + 1 }), tabindex: -1 }), h("b", {}, `P${i + 1}`), input, btn("edit", edit, [ic("pen")], { "aria-label": t("Avatar of player {n}", { n: i + 1 }) })); })); };
  lines(); const on = trip.load(), d = daily(), link = (id: string, name: string, f: () => void) => btn("link", f, [t(name)], { "data-link": id });
  root.replaceChildren(h("main", { class: "title" }, h("h1", { "aria-label": "Hot Spot Hunt. " + t("Flip a card, travel the world, collect photos!") }, ...["HOT SPOT", "HUNT"].map((w) => h("span", { class: "w", "data-w": w, "aria-hidden": "true" }, w)), h("span", { class: "loop" }, t("Flip a card, travel the world, collect photos!"))),
    h("div", { class: "corner" }, langToggle(desk.setLang), sound()),
    h("div", { class: "panel" }, group(t("Traveler"), CHARA.map((c, i) => [i, [h("img", { src: faces[i], alt: "" }), h("span", {}, t(c.name))], c.color] as [number, Node[], string]), () => pick.me, (v) => { pick.me = v; lines(); }, "chars"),
      h("div", { class: "duo" }, h("p", { class: "lab" }, t("People")), group(t("People"), [1, 2, 3, 4].map((n) => [n, [String(n)]] as [number, string[]]), () => pick.people, (v) => { pick.people = v; if (v > 1) pick.cpus = 0; lines(); }), h("p", { class: "lab" }, t("Computer")), cpuBox), sum, people,
      on ? btn("main resume", () => { unlock(); sfx.goal(); desk.resume(); }, [t("Continue the trip"), h("small", {}, trip.changed() ? t("Now with {n} travelers", { n: on.players.length }) : t("Round {n}", { n: on.round }))]) : null,
      h("button", { class: (on ? "second" : "main") + " go", type: "button", onclick: go }, t(on ? "Start a new trip" : "Start the trip")),
      h("details", { class: "extra" }, h("summary", {}, t("Rules, passport and more")), btn("daily", () => dailySheet(root, sight), [h("img", { src: sight(d.key), alt: "" }), h("span", {}, h("small", {}, t("Today's discovery")), h("b", {}, placeName(d.key))), h("em", {}, d.found ? t("found") : t("not found yet"))]),
        h("div", { class: "links" }, link("help", "How to play", () => help(root)), link("tutorial", "Tutorial", () => tutorial(root)), btn("link", () => passportSheet(root, sight), [`${t("Passport")} ${Object.keys(passport()).length}/${PLACES.length}`], { "data-link": "passport" }), link("records", "Records", () => recordsSheet(root, faces, portrait)), link("minis", "All mini-games", () => miniList(root, { name: profile(0).name || t("You"), face: faceOf(0, pick.me), color: CHARA[pick.me].color })))))));
  root.querySelector(".panel")!.scrollTop = top;
}
