import { sfx } from "../audio.ts";
import { SOURCES } from "../core/game.ts";
import type { GameEvent, GameState, Source } from "../core/types.ts";
import { num, t } from "../i18n.ts";
import { addRecords } from "../store.ts";
import { CHARA } from "../view/travelers.ts";
import { h, ic } from "./dom.ts";
import { btn, modal } from "./modal.ts";
import { isYou, lookOf, nameOf, placeName } from "./names.ts";
import { photoOf } from "../core/world.ts";
import { souvenirName } from "./hud.ts";
import { heads } from "./table.ts";

export const SOURCE: Record<Source, string> = { start: "At the start", mini: "Mini-game prizes", duel: "One against all", job: "Odd jobs", surprise: "Surprises", photo: "Souvenir photos", port: "Ports", shop: "Shops" };
const sign = (n: number) => (n > 0 ? "+" + n : n < 0 ? "−" + -n : "0");

/** Who won and with which photos, and where every coin came from. All totals are sums of the lines above them. */
export function endScreen(root: HTMLElement, s: GameState, e: Extract<GameEvent, { t: "win" }>, o: { face: (p: number) => string; snap: (p: number, k: string) => string; news: number; again: () => void; title: () => void }) {
  root.querySelector(".toast")?.remove(); const P = e.ranking.map((i) => s.players[i]), w = P[0], tie = e.ranks.filter((r) => r === 1).length > 1, used = SOURCES.filter((k) => P.some((p) => p.ledger[k])), head = heads(P.map((p) => ({ face: o.face(p.id), name: nameOf(p), color: CHARA[p.chara].color })));
  addRecords(P.flatMap((p) => (p.kind === "human" ? [{ name: p.name, you: !!p.you, chara: p.chara, rank: e.ranks[p.id], photos: p.photos.length, coins: p.coins, rounds: s.round, players: P.length, at: new Date().toISOString(), look: lookOf(p) }] : [])));
  const leave = (f: () => void) => () => { sfx.tap(); m.remove(); f(); }, m = modal(root, t("Results"), "end", h("div", { class: "top3" }, h("img", { class: "champ", src: o.face(w.id), alt: "", style: `--c:${CHARA[w.chara].color}` }), h("h2", {}, tie ? t("A shared first place!") : isYou(w) ? t("You win Hot Spot Hunt!") : t("{n} wins Hot Spot Hunt!", { n: nameOf(w) })), h("p", {}, num(s.round, "round"))),
    h("ol", {}, ...P.map((p) => h("li", { style: `--c:${CHARA[p.chara].color}`, "data-seat": p.id }, h("b", {}, String(e.ranks[p.id])), h("img", { src: o.face(p.id), alt: "" }), h("span", {}, nameOf(p)), h("i", { class: "pn" }, ic("camera"), String(p.photos.length)), h("i", {}, ic("coin"), String(p.coins))))), h("p", { class: "note" }, t("Most souvenir photos win. Equal photos: more coins.")),
    w.photos.length ? h("div", { class: "pics endpics" }, ...w.photos.map((k, i) => h("figure", {}, h("img", { src: o.snap(w.id, k), alt: "" }), h("figcaption", {}, h("b", {}, placeName(photoOf(k).key)), h("small", {}, souvenirName(k)), e.early && i === w.photos.length - 1 && w.photos.at(-2) === k ? h("small", {}, t("Bonus photo")) : null)))) : null,
    h("details", {}, h("summary", {}, t("Where the coins came from")), h("div", { class: "scroll" }, h("table", { class: "ledger", "data-table": "coins" }, head(t("Reward")), h("tbody", {}, ...used.map((k) => h("tr", { "data-row": k }, h("th", { scope: "row" }, t(SOURCE[k])), ...P.map((p) => h("td", { class: p.ledger[k] < 0 ? "neg" : "" }, sign(p.ledger[k])))))), h("tfoot", {}, h("tr", {}, h("th", { scope: "row" }, t("Coins in total")), ...P.map((p) => h("td", {}, String(used.reduce((n, k) => n + p.ledger[k], 0))))))))),
    o.news ? h("p", { class: "note luck" }, t("New passport stamps on this trip: {n}", { n: o.news })) : null, h("div", { class: "row" }, btn("second", leave(o.title), [t("To the title")]), btn("main", leave(o.again), [t("Rematch, same setup")]))); m.scrollTop = 0; return m;
}
