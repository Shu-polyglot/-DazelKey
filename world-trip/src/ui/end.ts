import { sfx } from "../audio.ts";
import { POINTS, score, SOURCES, total, type Part } from "../core/score.ts";
import type { GameState, Source } from "../core/types.ts";
import { num, t } from "../i18n.ts";
import { addRecords } from "../store.ts";
import { CHARA } from "../view/travelers.ts";
import { h, ic } from "./dom.ts";
import { btn, modal } from "./modal.ts";
import { isYou, lookOf, nameOf } from "./names.ts";
import { heads } from "./table.ts";

export const SOURCE: Record<Source, string> = { start: "At the start", gift: "Welcome reward", spaces: "Coin spaces", events: "Events", album: "Photo album", hot: "Hot spots", mini: "Mini-game prizes", round: "Standings, every round", final: "Standings, final", tricks: "Tricks", special: "Special spaces", quest: "Quests", spent: "Spent (rides, photos, events)" };
const PART: Record<Part, string> = { stamps: "Stamps × {n}", photos: "Photos × {n}", hots: "Hot spots × {n}", coins: "Coins × {n}" };
const sign = (n: number) => (n > 0 ? "+" + n : n < 0 ? "−" + -n : "0");

/** Who won, where every coin came from, and the trip points. All totals are sums of the lines above them. */
export function endScreen(root: HTMLElement, s: GameState, rank: number[], o: { face: (p: number) => string; news: number; again: () => void; title: () => void }) {
  root.querySelector(".toast")?.remove(); const w = s.players[rank[0]], P = rank.map((i) => s.players[i]), S = P.map((p) => score(p)), used = SOURCES.filter((k) => P.some((p) => p.ledger[k])), head = heads(P.map((p) => ({ face: o.face(p.id), name: nameOf(p), color: CHARA[p.chara].color })));
  addRecords(P.flatMap((p, k) => (p.kind === "human" ? [{ name: p.name, you: !!p.you, chara: p.chara, rank: k + 1, points: total(S[k]), rounds: s.round, players: P.length, at: new Date().toISOString(), look: lookOf(p) }] : [])));
  const leave = (f: () => void) => () => { sfx.tap(); m.remove(); f(); }, m = modal(root, t("Results"), "end", h("div", { class: "top3" }, h("img", { class: "champ", src: o.face(w.id), alt: "", style: `--c:${CHARA[w.chara].color}` }), h("h2", {}, isYou(w) ? t("You win Hot Spot Hunt!") : t("{n} wins Hot Spot Hunt!", { n: nameOf(w) })), h("p", {}, num(s.round, "round"))),
    h("ol", {}, ...P.map((p, k) => h("li", { style: `--c:${CHARA[p.chara].color}` }, h("b", {}, String(k + 1)), h("img", { src: o.face(p.id), alt: "" }), h("span", {}, nameOf(p)), h("i", {}, ic("city"), String(p.stamps.length)), h("i", {}, ic("camera"), String(p.photos.length)), h("i", {}, ic("coin"), String(p.coins))))),
    h("details", {}, h("summary", {}, t("Where the coins came from")), h("div", { class: "scroll" }, h("table", { class: "ledger", "data-table": "coins" }, head(t("Reward")), h("tbody", {}, ...used.map((k) => h("tr", { "data-row": k }, h("th", { scope: "row" }, t(SOURCE[k])), ...P.map((p) => h("td", { class: p.ledger[k] < 0 ? "neg" : "" }, sign(p.ledger[k])))))), h("tfoot", {}, h("tr", {}, h("th", { scope: "row" }, t("Coins in total")), ...P.map((p) => h("td", {}, String(used.reduce((n, k) => n + p.ledger[k], 0))))))))),
    h("details", {}, h("summary", {}, t("Trip points")), h("div", { class: "scroll" }, h("table", { class: "ledger", "data-table": "points" }, head(t("Points")), h("tbody", {}, ...(Object.keys(POINTS) as Part[]).map((k, i) => h("tr", {}, h("th", { scope: "row" }, t(PART[k], { n: POINTS[k] })), ...S.map((l) => h("td", {}, h("small", {}, `${l[i].n} → `), String(l[i].points)))))), h("tfoot", {}, h("tr", {}, h("th", { scope: "row" }, t("Total")), ...S.map((l) => h("td", {}, String(total(l)))))))), h("p", { class: "note" }, t("The winner is the first one back at START. The points are your trip record; they do not change the places."))), o.news ? h("p", { class: "note luck" }, t("New passport stamps on this trip: {n}", { n: o.news })) : null,
    h("div", { class: "row" }, btn("second", leave(o.title), [t("To the title")]), btn("main", leave(o.again), [t("Rematch, same setup")]))); m.scrollTop = 0; return m;
}
