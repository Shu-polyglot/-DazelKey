import type { Look } from "../avatar.ts";
import { DAILY, FACTS } from "../core/daily.ts";
import { PLACES } from "../core/world.ts";
import { lang, nth, t } from "../i18n.ts";
import { clearRecords, daily, passport, records } from "../store.ts";
import { CHARA } from "../view/travelers.ts";
import { h, ic, icon } from "./dom.ts";
import { flipBook } from "./book.ts";
import { pict } from "./pict.ts";
import { needSkins, prop } from "./prop.ts";
import { btn, modal, sheet } from "./modal.ts";

type Sight = (key: string) => string;
const day = (iso: string) => { const d = new Date(iso); return isNaN(+d) ? "" : d.toLocaleDateString(lang() === "ja" ? "ja-JP" : "en-GB", { year: "numeric", month: "short", day: "numeric" }); };

/* ---- passport: kept for good, also shows what is still missing ---- */
export function passportSheet(root: HTMLElement, sight: Sight) {
  needSkins(); return sheet(root, t("Passport"), "passbook", (b) => {
    const v = passport(), n = Object.keys(v).length, all = [...PLACES].sort((a, b) => Number(b.key in v) - Number(a.key in v)), PER = 6, stamp = (p: (typeof PLACES)[number]) => { const x = v[p.key]; return h("figure", { class: "stamp3 " + (x ? "" : "none"), "data-place": p.key }, h("i", {}, h("img", { src: sight(p.key), alt: "" })), h("figcaption", {}, h("b", {}, t(p.name)), h("small", {}, x ? day(x.first) : "?"))); };
    b.append(h("p", { class: "count" }, prop("passport"), h("strong", {}, `${n} / ${PLACES.length}`), h("small", { class: "sr" }, t("One stamp for each place you visit, kept on this device."))), flipBook(Array.from({ length: Math.ceil(all.length / PER) }, (_, i) => () => h("div", { class: "stamps" }, ...all.slice(i * PER, i * PER + PER).map(stamp)))));
  });
}

/* ---- discovery of the day: no streak, no loss ---- */
export function dailySheet(root: HTMLElement, sight: Sight) {
  return sheet(root, t("Today's discovery"), "", (b) => {
    const d = daily(), p = PLACES.find((x) => x.key === d.key)!, name = t(p.name); b.append(h("div", { class: "today" + (d.found ? " on" : "") }, h("img", { src: sight(d.key), alt: "" }), h("div", {}, h("h2", {}, name), d.found ? pict(t("You found it today."), "#star", icon.check()) : pict(t("Pass through or stop at {place} in any game today to find it.", { place: name }), "@walk", ">", "#star", "?"), d.found ? h("p", { class: "fact" }, t(FACTS[d.key])) : null)),
      h("p", { class: "sr" }, t("Just for fun: it has no effect on the game. If you miss a day, nothing is lost, nothing is reset, and every place comes round again within {n} days.", { n: DAILY.length })), h("p", { class: "lab" }, pict(t("Discoveries so far: {n} of {all}", { n: d.all.length, all: DAILY.length }), "#star", `${d.all.length}/${DAILY.length}`)), h("ul", { class: "facts" }, ...d.all.map((k) => h("li", {}, h("details", {}, h("summary", {}, h("img", { src: sight(k), alt: "" }), h("b", {}, t(PLACES.find((x) => x.key === k)!.name))), t(FACTS[k]))))));
  });
}

/* ---- records of this device ---- */
export function recordsSheet(root: HTMLElement, faces: string[], portrait: (l: Look) => string) {
  const s = sheet(root, t("Records"), "", (b) => {
    const r = records(); b.append(h("div", { class: "row tight" }, h("span", { class: "chip ink", "aria-label": t("Games: {n}", { n: r.games }) }, ic("game"), String(r.games)), h("span", { class: "chip gold", "aria-label": t("Wins: {n}", { n: r.wins }) }, ic("star"), String(r.wins)))); if (!r.list.length) { b.append(h("p", { class: "nophoto" }, pict(t("No records yet. Finish a trip to see it here."), "#trophy", "0"))); return; }
    b.append(h("p", { class: "sr" }, t("Best trips of the people on this device, by photos, then coins.")), h("ol", { class: "book" }, ...r.list.slice(0, 10).map((x, i) => h("li", { style: `--c:${CHARA[x.chara].color}` }, h("b", {}, String(i + 1)), h("img", { src: x.look ? portrait(x.look) : faces[x.chara], alt: "" }), h("span", {}, x.name || (x.you ? t("You") : t(CHARA[x.chara].name)), h("small", {}, `${day(x.at)} · ${nth(x.rank)}/${x.players}`)), h("strong", {}, ic("camera"), String(x.photos), h("small", {}, " ", ic("coin"), String(x.coins)))))),
      btn("link", () => { const q = modal(root, t("Clear records"), "", h("h2", {}, t("Delete all records on this device?")), h("div", { class: "row" }, btn("second", () => q.remove(), [t("Cancel")], { "data-close": true }), btn("main", () => { clearRecords(); q.remove(); s.redraw(); }, [t("Delete")]))); }, [t("Clear records")]));
  }); return s;
}
