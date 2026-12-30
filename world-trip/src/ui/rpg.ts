import { fromConfig, PRESETS, type Look, type Part } from "../avatar.ts";
import { AREA_OF, ITEMS, NEAR_OF, region, REGION_OF, REGIONS, type Item, type RegionKey } from "../core/regions.ts";
import { bagSize, FRIEND, GEAR, levelOf, localIn, MAIN, MAX_LEVEL, MAX_SIDE, questOf, SIDE, xpFor, type Doing, type Hero, type Local, type Quest } from "../core/rpg.ts";
import { lang, num, t } from "../i18n.ts";
import type { Glyph } from "../view/look.ts";
import { h, ic, type Child } from "./dom.ts";
import { btn, sheet } from "./modal.ts";
import { placeName } from "./names.ts";

export const ITEM_ICON: Record<Item, Glyph> = { gear: "umbrella", boots: "walk", ticket: "pass", snack: "snack", charm: "star", map: "chart", sweets: "gift" };
export const itemChip = (k: Item, cls = "ink", pre = "") => h("span", { class: "chip " + cls }, ic(ITEM_ICON[k]), pre + t(ITEMS[k].name));
const ORDER: Part[] = ["body", "face", "skin", "hair", "hairColor", "eyes", "eyeColor", "brows", "mouth", "extra", "outfit", "outfitColor"];
export const localLook = (l: Local): Look => fromConfig({ ...Object.fromEntries(ORDER.map((k, i) => [k, l.look[i]])), wear: 0 }, PRESETS[0])!;
export const monthName = (m: number) => new Date(2024, m - 1, 15).toLocaleDateString(lang() === "ja" ? "ja-JP" : "en-GB", { month: "long" });
/** Where on earth a space is: sea, desert or range if it lies in one, else the closest named place, and the region */
export const whereIs = (pos: number) => { const a = AREA_OF[pos], r = t(region(REGION_OF[pos]).name); return `${a ? t(a.name) : t("near {n}", { n: placeName(NEAR_OF[pos]) })} · ${r}`; };
export const whereLine = (pos: number, month: number) => h("p", { class: "where" }, ic("chart"), h("span", {}, `${monthName(month)} · ${whereIs(pos)}`));
export const step = (d: Doing) => `${d.n}/${questOf(d.id).goal.n}`;
export const reward = (q: Quest) => [h("span", { class: "chip gold" }, ic("coin"), "+" + q.coins), h("span", { class: "chip" }, ic("star"), `${q.xp} XP`), q.item ? itemChip(q.item) : null];
export const levelText = (l: number) => { const g = GEAR.find((x) => x.level === l && l > 1); return [t("Draw 1 card"), l === 4 || l === 7 ? t("bag +1") : "", g ? t("new gear for your avatar: {n}", { n: t(g.name) }) : ""].filter(Boolean).join(" · "); };
const card = (q: Quest, d: Doing | null, state: string) => h("div", { class: "quest " + state, "data-quest": q.id }, h("p", {}, h("b", {}, t(q.name)), d ? h("em", {}, step(d)) : null), h("small", {}, t(q.text), q.region ? ` (${t(region(q.region).name)})` : ""), d ? h("div", { class: "meter" }, h("i", { style: `width:${(d.n / q.goal.n) * 100}%` })) : null, state === "done" ? null : h("span", { class: "fx" }, ...reward(q)));

export interface Traveler { name: string; face: string; hero: Hero }
/** Level, quests, bag and friends of everyone on this device */
export function journal(root: HTMLElement, all: Traveler[], face: (l: Look) => string, at = 0) {
  const s = sheet(root, t("Travel journal"), "journal", (b) => {
    const h0 = all[at].hero, l = levelOf(h0.xp), a = xpFor(l), z = xpFor(l + 1), side = h0.done.filter((k) => !k.startsWith("main-")), add = (...k: Child[]) => b.append(...k.filter((x): x is Node => !!x)); if (all.length > 1) add(h("div", { class: "tabs" }, ...all.map((x, i) => btn("tab face", () => { at = i; s.redraw(); }, [h("img", { src: x.face, alt: "" }), h("b", {}, x.name)], { "aria-pressed": String(i === at), style: "--m:#8a5cf0" }))));
    add(h("div", { class: "lvl" }, h("img", { src: all[at].face, alt: "" }), h("div", {}, h("p", {}, h("b", { "data-level": l }, t("Level {n}", { n: l })), h("small", {}, l < MAX_LEVEL ? t("{n} XP to level {l}", { n: z - h0.xp, l: l + 1 }) : t("highest level"))), h("div", { class: "meter" }, h("i", { style: `width:${l < MAX_LEVEL ? ((h0.xp - a) / (z - a)) * 100 : 100}%` })), l < MAX_LEVEL ? h("small", {}, t("At level {n}: {x}", { n: l + 1, x: levelText(l + 1) })) : null)),
      h("p", { class: "note" }, t("Levels bring looks, choices and one card. They never make anyone walk faster. All of this is kept on this device.")),
      h("h3", {}, t("Main quest"), " ", h("small", {}, `${MAIN.filter((q) => h0.done.includes(q.id)).length}/${MAIN.length}`)), h0.main ? card(questOf(h0.main.id), h0.main, "") : h("p", { class: "note luck" }, t("You finished the whole story. The world knows your name!")),
      h("h3", {}, t("Regional quests"), " ", h("small", {}, t("{a} of {b} done", { a: side.length, b: SIDE.length }))), ...(h0.quests.length ? h0.quests.map((d) => card(questOf(d.id), d, "")) : [h("p", { class: "note" }, t("Talk to the local at any named place to get one. You can carry {n} at once.", { n: MAX_SIDE }))]),
      h("h3", {}, t("Bag"), " ", h("small", {}, `${h0.items.length}/${bagSize(h0)}`)), h0.items.length ? h("ul", { class: "rules bagl" }, ...h0.items.map((k) => h("li", { "data-item": k }, h("i", { class: "g" }, ic(ITEM_ICON[k])), h("span", {}, h("b", {}, t(ITEMS[k].name) + " "), t(ITEMS[k].note))))) : h("p", { class: "note" }, t("Empty. Locals, markets, quests and events have things for you.")),
      h("h3", {}, t("People and regions")), h("div", { class: "folk" }, ...REGIONS.map((r) => { const p = localIn(r.key), n = h0.friends[r.key] ?? 0; return h("figure", { class: n ? "" : "none", "data-region": r.key }, h("img", { src: face(localLook(p)), alt: "" }), h("figcaption", {}, h("b", {}, n ? t(p.name) : "?"), h("small", {}, t(r.name)), h("small", {}, t(r.climate)), h("span", { class: "hearts", role: "img", "aria-label": t("Friendship {n}", { n }) }, ...Array.from({ length: FRIEND }, (_, i) => h("i", { class: i < n ? "on" : "" }))))); })));
    if (side.length) add(h("details", {}, h("summary", {}, t("Finished quests"), h("small", {}, String(h0.done.length))), ...h0.done.map((k) => card(questOf(k), null, "done"))));
  }); return s;
}
export const friendly = (h0: Hero, k: RegionKey) => (h0.friends[k] ?? 0) >= FRIEND;
export const quests = (h0: Hero) => (h0.main ? [h0.main, ...h0.quests] : h0.quests);
export const cardsText = (n: number) => num(n, "card");
