import { GIFT_COINS } from "../core/game.ts";
import type { PlayerSetup } from "../core/types.ts";
import { CHARA } from "../view/travelers.ts";
import { sfx, unlock } from "../audio.ts";
import { lang, t, type Lang } from "../i18n.ts";
import { levelOf } from "../core/rpg.ts";
import { journal } from "./rpg.ts";
import { daily, hero, NAME_MAX, passport, profile, saved, setProfile } from "../store.ts";
import { PLACES } from "../core/world.ts";
import type { Look } from "../avatar.ts";
import { avatarSheet, type Shoot } from "./avatar.ts";
import { h, ic } from "./dom.ts";
import { chip, help, tutorial } from "./guide.ts";
import { miniList } from "./minigame.ts";
import { btn } from "./modal.ts";
import { placeName, worn } from "./names.ts";
import { dailySheet, passportSheet, recordsSheet } from "./panels.ts";

export interface Desk { faces: string[]; portrait: (l: Look) => string; shoot: Shoot; dress: (looks: (Look | undefined)[], me: number) => void; sight: (key: string) => string; start: (p: PlayerSetup[]) => void; setLang: (l: Lang) => void }
/** The choices stay when the language changes or a trip ends */
const pick = { me: 0, people: 1, open: false };
export const langToggle = (set: (l: Lang) => void) => h("div", { class: "langs", role: "group", "aria-label": "Language / 言語" }, ...([["ja", "日本語"], ["en", "English"]] as [Lang, string][]).map(([l, n]) => h("button", { type: "button", lang: l, "aria-pressed": String(lang() === l), onclick: () => { sfx.tap(); if (lang() !== l) set(l); } }, n)));

export function titleScreen(root: HTMLElement, desk: Desk) {
  const { faces, sight, portrait } = desk, faceOf = (i: number, c: number) => { const l = worn(i); return l ? portrait(l) : faces[c]; }, order = () => [0, 1, 2, 3].map((i) => (pick.me + i) % 4), top = root.querySelector(".panel")?.scrollTop ?? 0;
  const group = <T,>(name: string, opts: [T, (Node | string)[], string?][], get: () => T, set: (v: T) => void, cls = "") => { const g = h("div", { class: "opts " + cls, role: "group", "aria-label": name }), all = opts.map(([v, kids, c]) => { const b = h("button", { type: "button", style: c ? `--c:${c}` : undefined, onclick: () => { unlock(); sfx.tap(); set(v); draw(); } }, ...kids); return [v, b] as const; }), draw = () => all.forEach(([v, b]) => b.setAttribute("aria-pressed", String(get() === v))); g.append(...all.map(([, b]) => b)); draw(); return g; };
  const start = () => { sfx.goal(); const gift = !saved.seen("gift"); saved.see("gift"); desk.start(order().map((c, i) => ({ chara: c, kind: i < pick.people ? "human" : "cpu", name: i < pick.people ? profile(i).name.trim() : "", you: i === 0 && pick.people === 1 ? true : undefined, gift: gift && i < pick.people ? true : undefined }))); };
  const go = () => { unlock(); if (saved.seen("tutorial")) start(); else tutorial(root, start); };
  // one line per person: avatar and name. The figures behind the title wear the same looks.
  const people = h("div", { class: "people" }), lines = () => { const looks: (Look | undefined)[] = []; order().slice(0, pick.people).forEach((c, i) => (looks[c] = worn(i))); desk.dress(looks, pick.me); people.replaceChildren(...order().slice(0, pick.people).map((c, i) => {
    const p = profile(i), base = pick.people === 1 ? t("You") : t(CHARA[c].name), input = h("input", { type: "text", maxlength: NAME_MAX, value: p.name, placeholder: t("left empty: {n}", { n: base }), "aria-label": t("Name of player {n}", { n: i + 1 }), autocomplete: "off", enterkeyhint: "done" }) as HTMLInputElement; input.addEventListener("input", () => setProfile(i, { name: input.value })); input.addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Enter") input.blur(); });
    const edit = () => avatarSheet(root, i, c, desk.shoot, lines); return h("div", { class: "person", style: `--c:${CHARA[c].color}` }, btn("pic", edit, [h("img", { src: faceOf(i, c), alt: "" })], { "aria-label": t("Avatar of player {n}", { n: i + 1 }), tabindex: -1 }), h("b", {}, `P${i + 1}`, h("small", { class: "lv" }, "Lv" + levelOf(hero(i).xp))), input, btn("edit", edit, [ic("pen"), h("span", {}, t("Avatar"))], { "aria-label": t("Avatar of player {n}", { n: i + 1 }) })); })); };
  lines(); const d = daily(), link = (id: string, name: string, f: () => void) => btn("link", f, [t(name)], { "data-link": id });
  root.replaceChildren(h("main", { class: "title" + (pick.open ? " open" : "") }, h("h1", { "aria-label": "Hot Spot Hunt" }, ...["HOT SPOT", "HUNT"].map((w) => h("span", { class: "w", "aria-hidden": "true" }, w))),
    h("div", { class: "gate" }, h("i", { class: "rule", "aria-hidden": "true" }), h("button", { type: "button", class: "enter", onclick: () => { unlock(); sfx.tap(); pick.open = true; root.querySelector(".title")!.classList.add("open"); (root.querySelector(".panel .main") as HTMLElement).focus({ preventScroll: true }); } }, t("Tap to begin"))), langToggle(desk.setLang),
    h("div", { class: "panel" }, h("p", { class: "lab" }, t("Choose your traveler") + " ", h("small", {}, t("sets your color and first look"))), group(t("Traveler"), CHARA.map((c, i) => [i, [h("img", { src: faces[i], alt: "" }), h("span", {}, t(c.name))], c.color] as [number, Node[], string]), () => pick.me, (v) => { pick.me = v; lines(); }, "chars"),
      h("p", { class: "lab" }, t("Players on this device") + " ", h("small", {}, t("the computer plays the rest"))), group(t("Players"), [1, 2, 3, 4].map((n) => [n, [String(n)]] as [number, string[]]), () => pick.people, (v) => { pick.people = v; lines(); }),
      h("p", { class: "lab" }, t("Name and avatar") + " ", h("small", {}, t("Leave it empty to use the default name."))), people,
      saved.seen("gift") ? null : h("p", { class: "gift" }, chip("coin", "+" + GIFT_COINS, "gold"), t("First game: {n} coins for sure (100%) on your first turn", { n: GIFT_COINS })),
      h("button", { class: "main", type: "button", onclick: go }, t("Start the trip")),
      btn("daily", () => dailySheet(root, sight), [h("img", { src: sight(d.key), alt: "" }), h("span", {}, h("small", {}, t("Today's discovery")), h("b", {}, placeName(d.key))), h("em", {}, d.found ? t("found") : t("not found yet"))]),
      h("div", { class: "links" }, link("help", "How to play", () => help(root)), link("tutorial", "Tutorial", () => tutorial(root)), btn("link", () => passportSheet(root, sight), [`${t("Passport")} ${Object.keys(passport()).length}/${PLACES.length}`], { "data-link": "passport" }), link("journal", "Travel journal", () => journal(root, order().slice(0, pick.people).map((c, i) => ({ name: profile(i).name || (pick.people === 1 ? t("You") : t(CHARA[c].name)), face: faceOf(i, c), hero: hero(i) })), portrait)), link("records", "Records", () => recordsSheet(root, faces, portrait)), link("minis", "All mini-games", () => miniList(root, { name: profile(0).name || t("You"), face: faceOf(0, pick.me), color: CHARA[pick.me].color }))))));
  root.querySelector(".panel")!.scrollTop = top;
}
