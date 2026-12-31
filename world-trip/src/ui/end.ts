import { flagImg } from "../view/flags.ts";
import { sfx } from "../audio.ts";
import { SOURCES } from "../core/game.ts";
import type { GameEvent, GameState, Source } from "../core/types.ts";
import { photoOf, PLACES } from "../core/world.ts";
import { nth, num, t } from "../i18n.ts";
import { addRecords, passport } from "../store.ts";
import type { Glyph } from "../view/look.ts";
import { CHARA } from "../view/travelers.ts";
import { h, ic } from "./dom.ts";
import { flipBook } from "./book.ts";
import { photoCard } from "./photocard.ts";
import { souvenirName } from "./hud.ts";
import { btn, sheet } from "./modal.ts";
import { lookOf, nameOf, placeName } from "./names.ts";
import { medal, pict, type Tok } from "./pict.ts";
import { prop } from "./prop.ts";
import { heads } from "./table.ts";

export const SOURCE: Record<Source, string> = { start: "At the start", mini: "Mini-game prizes", duel: "One against all", job: "Odd jobs", surprise: "Surprises", photo: "Souvenir photos", port: "Ports", shop: "Shops" };
const SICON: Record<Source, Glyph> = { start: "start", mini: "die", duel: "all", job: "coin", surprise: "chance", photo: "camera", port: "plane", shop: "market" };
const sign = (n: number) => (n > 0 ? "+" + n : n < 0 ? "−" + -n : "0");

/** Under the winners' steps (view/show.ts): the photo album to leaf through, and the receipt for every coin. All totals are sums of the lines above them. */
export function endScreen(root: HTMLElement, s: GameState, e: Extract<GameEvent, { t: "win" }>, o: { face: (p: number) => string; snap: (p: number, k: string) => string; news: number; again: () => void; title: () => void }) {
  root.querySelector(".toast")?.remove(); const P = e.ranking.map((i) => s.players[i]), used = SOURCES.filter((k) => P.some((p) => p.ledger[k])); let who = P[0].id;
  addRecords(P.flatMap((p) => (p.kind === "human" ? [{ name: p.name, you: !!p.you, chara: p.chara, rank: e.ranks[p.id], photos: p.photos.length, coins: p.coins, rounds: s.round, players: P.length, at: new Date().toISOString(), look: lookOf(p) }] : [])));
  // why to go again: only true numbers, taken from the final result and from the passport
  const me = P.find((p) => p.kind === "human")!, top = P[0], behind = top.photos.length - me.photos.length, stamps = Object.keys(passport()).length, gap = e.ranks[me.id] === 1 ? (stamps < PLACES.length ? t("{n} places left to visit.", { n: PLACES.length - stamps }) : t("Every place visited!")) : behind > 0 ? t("{p}: {n} behind first place.", { p: nameOf(me), n: num(behind, "photo") }) : t("{p}: {n} behind first place.", { p: nameOf(me), n: num(top.coins - me.coins, "coin") });
  const say: Tok[] = e.ranks[me.id] === 1 ? ["#passport", `${stamps}/${PLACES.length}`, o.news ? "+" + o.news : null] : [medal(1), "−" + (behind > 0 ? behind : top.coins - me.coins), behind > 0 ? "@camera" : "@coin"];
  const receipt = () => sheet(root, t("Where the coins came from"), "receipt", (b) => b.append(h("table", { class: "ledger", "data-table": "coins" }, heads(P.map((p) => ({ face: o.face(p.id), name: nameOf(p), color: CHARA[p.chara].color })))(t("Reward")), h("tbody", {}, ...used.map((k) => h("tr", { "data-row": k }, h("th", { scope: "row" }, ic(SICON[k]), h("span", {}, t(SOURCE[k]))), ...P.map((p) => h("td", { class: p.ledger[k] < 0 ? "neg" : "" }, sign(p.ledger[k])))))), h("tfoot", {}, h("tr", {}, h("th", { scope: "row", "aria-label": t("Coins in total") }, ic("coin"), "="), ...P.map((p) => h("td", {}, String(used.reduce((n, k) => n + p.ledger[k], 0)))))))));
  const book = h("div", { class: "endbook" }), tabs = h("div", { class: "faces", role: "group", "aria-label": t("Photo album") }, ...P.map((p) => btn("fc", () => { who = p.id; draw(); }, [h("img", { src: o.face(p.id), alt: nameOf(p) })], { style: `--c:${CHARA[p.chara].color}`, "data-seat": p.id })));
  const draw = () => { const p = s.players[who], n = p.photos.length; tabs.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String((b as HTMLElement).dataset.seat === String(who)))); book.replaceChildren(n ? flipBook(p.photos.map((k, i) => () => h("figure", { class: "shot ph" }, photoCard({ src: o.snap(p.id, k), alt: souvenirName(k), label: [flagImg(photoOf(k).key), placeName(photoOf(k).key)], chip: e.early && who === e.ranking[0] && i === n - 1 && p.photos.at(-2) === k ? h("em", { "aria-label": t("Bonus photo") }, "×2") : null, cls: "leafcard" })))) : h("p", { class: "nophoto" }, pict(t("No photos this time"), "#camera", "0"))); };
  const leave = (f: () => void) => () => { sfx.tap(); m.remove(); f(); }, m = h("section", { class: "end", role: "dialog", "aria-label": t("Results") }, h("p", { class: "sr", role: "status" }, P.map((p) => `${nth(e.ranks[p.id])} ${nameOf(p)}: ${num(p.photos.length, "photo")}, ${num(p.coins, "coin")}`).join(". ")), h("div", { class: "desk" }, tabs, book, h("p", { class: "newstamp" }, pict(`${gap} ${t("Passport")} ${stamps}/${PLACES.length}`, ...say)), h("div", { class: "row" }, btn("second", receipt, [prop("coin"), t("Receipt")], { "data-link": "receipt" }), btn("second", leave(o.title), [ic("home"), t("Title")], { "aria-label": t("To the title") })), btn("main", leave(o.again), [ic("turn"), t("Again")], { "aria-label": t("Rematch, same setup") }))); draw(); root.append(m); return m;
}
