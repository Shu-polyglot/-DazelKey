import { ABILITIES, ALL_LIT, can, lit, NEED, PLACED, regionOf, TINT, type Ability } from "../core/signal.ts";
import { FACTS } from "../core/daily.ts";
import { FRIEND, type Hero } from "../core/rpg.ts";
import { region } from "../core/regions.ts";
import { t } from "../i18n.ts";
import { trail } from "../store.ts";
import { curtain } from "./curtain.ts";
import { h, ic } from "./dom.ts";
import { btn, sheet } from "./modal.ts";
import { placeName } from "./names.ts";

export const ABILITY: Record<Ability, { name: string; note: string }> = {
  pulse: { name: "Pulse", note: "Your detector hears signals 5 steps farther away." },
  resonance: { name: "Resonance", note: "You see distant signals on the map, and hear deep ones at places you already know." },
  echo: { name: "Echo", note: "Open Signals in the menu to play a found signal again." },
};
/** Everything that was found so far, and what the detector can do */
export function signalSheet(root: HTMLElement, seat: number, name: string, hero: Hero) {
  return sheet(root, t("Signals"), "signals", (b) => {
    const T = trail(seat), got = T.found.filter((k) => k !== "start"), n = lit(T.found).length, echo = can(T, "echo", hero); b.append(h("p", { class: "note" }, `${name} · ${t("Follow the cyan light and stop there. Signals tell stories; they never change coins, steps or chances.")}`),
      h("div", { class: "meter" }, h("i", { style: `width:${(got.length / PLACED.length) * 100}%` })), h("p", { class: "lab" }, t("{a} of {b} signals · {n} of {all} regions lit", { a: got.length, b: PLACED.length, n, all: ALL_LIT })),
      h("div", { class: "powers" }, ...ABILITIES.map((a) => h("div", { class: can(T, a, hero) ? "on" : "" }, h("i", { class: "g" }, ic("signal")), h("span", {}, h("b", {}, t(ABILITY[a].name)), h("small", {}, can(T, a, hero) ? t(ABILITY[a].note) : a === "echo" ? t("A local teaches it after {n} talks.", { n: FRIEND }) : t("After {n} signals", { n: NEED[a as "pulse" | "resonance"] })))))),
      h("div", { class: "found" }, ...(T.found.length ? T.found.map((k) => { const r = regionOf(k), kids = [h("b", {}, placeName(k)), h("small", {}, k === "start" ? t("All regions answer at once. The light you followed was the way home.") : t(FACTS[k]))], play = () => void curtain.play({ id: "echo", mood: "signal", over: "ECHO", title: placeName(k), sub: t(region(r).name), glyph: "signal", me: TINT[r], parts: [h("p", { class: "lore" }, kids[1].textContent!)], sec: 0, next: t("Close") }); return echo ? btn("sigrow", play, kids, { style: `--c:${TINT[r]}`, "data-signal": k }) : h("div", { class: "sigrow", style: `--c:${TINT[r]}`, "data-signal": k }, ...kids); }) : [h("p", { class: "note" }, t("Nothing yet. One is calling close to START."))])));
  });
}
