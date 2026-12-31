import { AIRPORTS, SEAPORTS } from "../core/board.ts";
import { duelOf, EXTRA, giftOf, HAND, JUMP_COST, MINI_PAY, PHOTO_COST, PICK_ROUND, ROUNDS } from "../core/game.ts";
import { JOBS } from "../core/jobs.ts";
import { SURPRISES } from "../core/surprise.ts";
import type { SpaceKind } from "../core/types.ts";
import { VEHICLE, VEHICLES } from "../core/vehicles.ts";
import { THEMES } from "../core/world.ts";
import { nth, num, pct, t } from "../i18n.ts";
import { saved } from "../store.ts";
import { drawFace, KIND, type Glyph } from "../view/look.ts";
import { cardBack, cardPic } from "./cards.ts";
import { h, ic, type Child } from "./dom.ts";
import { prop } from "./prop.ts";
import { btn, modal, sheet } from "./modal.ts";
import { placeName } from "./names.ts";

export const chip = (g: Glyph, text: string, cls = "") => h("span", { class: "chip " + cls }, ic(g), text);
const KINDS: SpaceKind[] = ["start", "country", "airport", "seaport", "shop", "train", "surprise", "job", "duel"];
const payRange = () => ({ a: Math.min(...JOBS.map((j) => j.pay)), b: Math.max(...JOBS.map((j) => j.pay)) });
const kindText = (k: SpaceKind) => ({ start: t("Stop here: 1 random vehicle card."), country: t("One of 12 countries. Quiet, unless it is a hot spot."), airport: t("Jump to another airport for {n} coins.", { n: JUMP_COST }), seaport: t("Jump to another seaport for {n} coins.", { n: JUMP_COST }), shop: t("Buy 1 of 3 vehicle cards."), train: t("A free train card."), surprise: t("One of {n} surprises, all equally likely.", { n: SURPRISES.length }), job: t("Work a little and earn {a} to {b} coins.", payRange()), duel: t("A mini-game, you against all others: +{a} if you win. 4 travelers: beat 2 of 3, or they get +{b} each. 3 travelers: beat both, or +{b} each. 2 travelers: beat the other, or +{c} for them.", { a: duelOf(4).one, b: duelOf(4).rest, c: duelOf(2).rest }) })[k];
const face = (k: SpaceKind) => { const c = drawFace(k, 128); c.setAttribute("aria-hidden", "true"); return c; };
const row = (k: SpaceKind) => h("li", {}, face(k), h("span", {}, h("b", {}, t(KIND[k].label) + " "), kindText(k)));
const line = (g: Glyph, a: string, b: string) => h("li", {}, prop("g:" + g, "g"), h("span", {}, h("b", {}, a + " "), b));
const pay = () => h("table", { class: "chance pay" }, h("caption", {}, t("Mini-game prizes")), h("thead", {}, h("tr", {}, h("th", {}, t("Travelers")), ...MINI_PAY.map((_, n) => h("th", { scope: "col" }, nth(n + 1))))), h("tbody", {}, ...[4, 3, 2].map((s) => h("tr", {}, h("th", { scope: "row" }, String(s)), ...MINI_PAY.map((n, i) => h("td", {}, i < s ? "+" + n : "–"))))), h("tfoot", {}, h("tr", {}, h("td", { colspan: 5 }, t("Ties get the same, and the next place is skipped.")))));
type Tab = "Basics" | "Spaces" | "Cards" | "Odds";
export function help(root: HTMLElement, tab: Tab = "Basics") {
  const pages: Record<Tab, () => Child[]> = {
    Basics: () => [h("p", { class: "lead" }, t("Collect the most souvenir photos in {n} rounds.", { n: ROUNDS })), h("ul", { class: "rules" },
      line("game", t("Mini-game"), t("Every round starts with one. It gives coins, and its result is the turn order. From round {n} on, last place picks it.", { n: PICK_ROUND })), line("card", t("Cards"), t("On your turn play 1 of your {n} cards. You draw a new one every turn.", { n: HAND })), line("walk", t("Forks"), t("You pick the road and walk on. Only the last space of your move counts.")),
      line("hot", t("Hot spots"), t("Three at a time, with pink signs and flags. End your move there and pay {n} coins for a photo. When all three are taken, three new ones appear.", { n: PHOTO_COST })), line("plane", t("Ports"), t("End your move in a port and jump along a line for {n} coins, once per turn.", { n: JUMP_COST })), line("start", t("The end"), t("After round {a}. If two or more share the lead in photos, up to {b} extra rounds follow: the first photo counts twice and ends the game.", { a: ROUNDS, b: EXTRA })), line("ranks", t("Winner"), t("Most souvenir photos win. Equal photos: more coins."))), pay(), h("p", { class: "tip" }, t("Drag to look around, pinch or scroll to zoom. Tap the small map to see the whole globe.")), h("div", { class: "row" }, btn("second", () => { m.remove(); tutorial(root); }, [t("Tutorial")]))],
    Spaces: () => [h("p", { class: "lead" }, t("Every space shows its icon and color.")), h("ul", { class: "spaces" }, ...KINDS.map(row), line("hot", t("Hot spot"), t("A country with a pink sign, a pink ring and two flags."))), h("h3", {}, t("Airports")), h("p", { class: "note" }, AIRPORTS.map(placeName).join(" · ")), h("h3", {}, t("Seaports")), h("p", { class: "note" }, SEAPORTS.map(placeName).join(" · ")), h("h3", {}, t("Hot spot themes")), h("ul", { class: "rules" }, ...THEMES.map((x) => line(x.icon, t(x.name), t("In each of the 12 countries."))))],
    Cards: () => [h("p", { class: "lead" }, t("Walking cards lie face down: 1, 2 or 3 spaces. You see the number when you play one. Vehicle cards lie face up.")), h("ul", { class: "rules vehs" }, ...VEHICLES.map((v) => h("li", {}, cardPic(v), h("span", {}, h("b", {}, t(VEHICLE[v].name) + " "), t(VEHICLE[v].note)), chip("coin", String(VEHICLE[v].price), "pay")))), h("p", { class: "note" }, t("You pay in the shop. Playing the card is free. You start with the cards 1, 1, 2, 2 and 3."))],
    Odds: () => { const P = (n: number) => t("{n} each", { n: pct(1 / n) }); return [h("p", { class: "lead" }, t("These are the real chances used by the game.")), h("table", { class: "chance" }, h("tbody", {}, ...([[t("New face-down card") + ": 1 / 2 / 3", P(3)], [t("Express train") + ": 4 / 5 / 6", P(3)], [t("Hot-air balloon") + ": 3–8", P(6)], [t("Vehicle card at START, in a shop, in a surprise"), P(VEHICLES.length)], [t("Odd job"), P(JOBS.length)], [t("Surprise"), P(SURPRISES.length)]] as [string, string][]).map(([a, b]) => h("tr", {}, h("th", { scope: "row" }, a), h("td", {}, b))))), h("h3", {}, t("All surprises")), h("ul", { class: "rules" }, h("li", {}, prop("g:all", "g"), h("span", {}, t("Three numbers = with 4, 3 or 2 travelers."))), ...SURPRISES.map((x) => line(x.good ? "smile" : "tired", t(x.title), t(x.text, { n: [4, 3, 2].map(giftOf).join(" / ") }))))]; },
  };
  const { m, redraw } = sheet(root, t("How to play"), "how", (b) => { b.append(h("div", { class: "tabs" }, ...(Object.keys(pages) as Tab[]).map((k) => btn("tab text", () => { tab = k; redraw(); }, [t(k)], { "aria-pressed": String(k === tab), style: "--m:#457176" }))), ...pages[tab]().filter((x): x is Node => !!x)); }); return m;
}

/** Six short pages. Can be skipped at any time and read again from Help or the title. */
export function tutorial(root: HTMLElement, done: () => void = () => {}) {
  let i = 0; const faces = (...k: SpaceKind[]) => h("div", { class: "tut-art" }, ...k.map(face)), art = (...g: Glyph[]) => h("div", { class: "tut-art" }, ...g.map((x) => prop({ camera: "camera", ranks: "podium", game: "die5", coin: "coin", hot: "sign" }[x as string] ?? "g:" + x))), cards = h("div", { class: "tut-art" }, cardBack(), cardBack(), cardPic(3), cardPic("train"));
  const pages: [string, string, HTMLElement][] = [
    [t("Welcome to Hot Spot Hunt!"), t("Travel the world and take souvenir photos. After {n} rounds, most photos win.", { n: ROUNDS }), art("camera", "ranks")],
    [t("First a mini-game"), t("Every round starts with one. The better your place, the more coins: {a} for the winner, who also goes first.", { a: MINI_PAY[0] }), art("game", "coin")],
    [t("Then play 1 card"), t("Walking cards lie face down: 1, 2 or 3 spaces. Vehicle cards are open. At a fork you choose the road."), cards],
    [t("Go to a hot spot"), t("Three countries with pink signs. End your move there and pay {n} coins for a photo.", { n: PHOTO_COST }), art("hot", "coin", "camera")],
    [t("Take a shortcut"), t("Airports and seaports are linked: {n} for a jump. Shops, train spaces and START have vehicle cards.", { n: num(JUMP_COST, "coin") }), art("plane", "ferry", "train", "coach")],
    [t("Read the spaces"), t("Shop, train, surprise, odd job and one against all. The full list is under Help."), faces("shop", "train", "surprise", "job", "duel")],
  ];
  const end = () => { saved.see("tutorial"); m.remove(); done(); }, body = h("div", { class: "tut", "aria-live": "polite" }), m = modal(root, t("Tutorial"), "tutorial", body);
  const draw = () => { const [a, b, pic] = pages[i], last = i === pages.length - 1; body.replaceChildren(h("header", {}, h("small", {}, `${t("Tutorial")} ${i + 1}/${pages.length}`), btn("link skip", end, [t(last ? "Close" : "Skip")], { "data-close": true })), pic, h("h2", {}, a), h("p", {}, b), h("div", { class: "dots", "aria-hidden": "true" }, ...pages.map((_, k) => h("i", { class: k === i ? "on" : "" }))), h("div", { class: "row" }, i ? btn("second", () => { i--; draw(); }, [t("Back")]) : null, btn("main", () => { if (last) end(); else { i++; draw(); } }, [t(last ? "Got it" : "Next")]))); body.querySelector<HTMLElement>(".main")!.focus({ preventScroll: true }); }; draw(); return m;
}
