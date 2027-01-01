import { DAILY, FACTS } from "../core/daily.ts";
import { PLACES } from "../core/world.ts";
import { t } from "../i18n.ts";
import { daily } from "../store.ts";
import { h, icon } from "./dom.ts";
import { pict } from "./pict.ts";
import { sheet } from "./modal.ts";

type Sight = (key: string) => string;
/* ---- discovery of the day: no streak, no loss ---- */
export function dailySheet(root: HTMLElement, sight: Sight) {
  return sheet(root, t("Today's discovery"), "", (b) => {
    const d = daily(), p = PLACES.find((x) => x.key === d.key)!, name = t(p.name); b.append(h("div", { class: "today" + (d.found ? " on" : "") }, h("img", { src: sight(d.key), alt: "" }), h("div", {}, h("h2", {}, name), d.found ? pict(t("You found it today."), "#star", icon.check()) : pict(t("Pass through or stop at {place} in any game today to find it.", { place: name }), "@walk", ">", "#star", "?"), d.found ? h("p", { class: "fact" }, t(FACTS[d.key])) : null)),
      h("p", { class: "sr" }, t("Just for fun: it has no effect on the game. If you miss a day, nothing is lost, nothing is reset, and every place comes round again within {n} days.", { n: DAILY.length })), h("p", { class: "lab" }, pict(t("Discoveries so far: {n} of {all}", { n: d.all.length, all: DAILY.length }), "#star", `${d.all.length}/${DAILY.length}`)), h("ul", { class: "facts" }, ...d.all.map((k) => h("li", {}, h("details", {}, h("summary", {}, h("img", { src: sight(k), alt: "" }), h("b", {}, t(PLACES.find((x) => x.key === k)!.name))), t(FACTS[k]))))));
  });
}
