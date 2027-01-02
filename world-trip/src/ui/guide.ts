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
import { h, ic, icon, type Child } from "./dom.ts";
import { does, effect, medal, pict, type Tok } from "./pict.ts";
import { prop } from "./prop.ts";
import { btn, modal, sheet } from "./modal.ts";
import { placeName } from "./names.ts";

export const chip = (g: Glyph, text: string, cls = "") => h("span", { class: "chip " + cls }, ic(g), text);
const KINDS: SpaceKind[] = ["start", "country", "airport", "seaport", "shop", "train", "surprise", "job", "duel", "plain"];
const payRange = () => ({ a: Math.min(...JOBS.map((j) => j.pay)), b: Math.max(...JOBS.map((j) => j.pay)) });
const kindText = (k: SpaceKind) => ({ start: t("Stop here: 1 random vehicle card."), plain: t("An ordinary space: nothing happens."), country: t("One of 12 countries. An ordinary space: nothing happens, unless it is a hot spot."), airport: t("Jump to another airport for {n} coins.", { n: JUMP_COST }), seaport: t("Jump to another seaport for {n} coins.", { n: JUMP_COST }), shop: t("Buy 1 of 3 vehicle cards."), train: t("A free train card."), surprise: t("One of {n} surprises, all equally likely.", { n: SURPRISES.length }), job: t("Work a little and earn {a} to {b} coins.", payRange()), duel: t("A mini-game, you against all others: +{a} if you win. 4 travelers: beat 2 of 3, or they get +{b} each. 3 travelers: beat both, or +{b} each. 2 travelers: beat the other, or +{c} for them.", { a: duelOf(4).one, b: duelOf(4).rest, c: duelOf(2).rest }) })[k];
const face = (k: SpaceKind) => { const c = drawFace(k, 128); c.setAttribute("aria-hidden", "true"); return c; };
/** What a space does, as a picture */
const kindSay = (k: SpaceKind): Tok[] => ({ start: ["@card", "+1"], country: ["@city", 12], plain: ["@walk"], airport: ["@plane", "@coin", "−" + JUMP_COST], seaport: ["@ferry", "@coin", "−" + JUMP_COST], shop: ["@coin", ">", "@card"], train: ["@train", "+1"], surprise: ["@chance", SURPRISES.length, "@die"], job: ["@coin", `+${payRange().a}–${payRange().b}`], duel: ["@person", "VS", "@all", "@coin", "+" + duelOf(4).one] })[k] as Tok[];
const row = (k: SpaceKind) => h("li", {}, face(k), h("span", {}, h("b", {}, t(KIND[k].label)), pict(kindText(k), ...kindSay(k))));
const line = (g: Glyph, a: string, b: string, ...say: Tok[]) => h("li", {}, prop("g:" + g, "g"), h("span", {}, h("b", {}, a), pict(b, ...say)));
/** The same page in full sentences, folded away */
const read = (...x: [string, string][]) => h("details", { class: "read" }, h("summary", { "aria-label": t("Details") }, ic("talk")), h("ul", {}, ...x.map(([a, b]) => h("li", {}, h("b", {}, a + " "), b))));
const pay = () => h("table", { class: "chance pay" }, h("caption", { class: "sr" }, t("Mini-game prizes")), h("thead", {}, h("tr", {}, h("th", { "aria-label": t("Travelers") }, ic("person")), ...MINI_PAY.map((_, n) => h("th", { scope: "col", "aria-label": nth(n + 1) }, medal(n + 1))))), h("tbody", {}, ...[4, 3, 2].map((s) => h("tr", {}, h("th", { scope: "row" }, String(s)), ...MINI_PAY.map((n, i) => h("td", {}, i < s ? "+" + n : "–"))))));
/** The rules in order: the picture for everybody, the sentence for reading */
const RULES = (): [Glyph, string, string, Tok[]][] => [
  ["game", t("Mini-game"), t("Every round starts with one. It gives coins, and its result is the turn order. From round {n} on, last place picks it.", { n: PICK_ROUND }), ["#die5", ">", "#coin", "+", "@ranks"]], ["card", t("Cards"), t("On your turn play 1 of your {n} cards. You draw a new one every turn.", { n: HAND }), [`1/${HAND}`, "@card", ">", "@walk"]], ["walk", t("Forks"), t("You pick the road and walk on. Only the last space of your move counts."), ["@walk", ">", "@swap", ">", "@stop"]],
  ["hot", t("Hot spots"), t("Three at a time. The whole country glows, under a pillar of light. End your move there and pay {n} coins for a photo. When all three are taken, three new ones appear.", { n: PHOTO_COST }), ["#sign", "@coin", "−" + PHOTO_COST, ">", "#camera"]], ["plane", t("Ports"), t("End your move in a port and jump along a line for {n} coins, once per turn.", { n: JUMP_COST }), ["@plane", "@ferry", "@coin", "−" + JUMP_COST]], ["start", t("The end"), t("After round {a}. If two or more share the lead in photos, up to {b} extra rounds follow: the first photo counts twice and ends the game.", { a: ROUNDS, b: EXTRA }), ["@turn", ROUNDS, h("small", {}, `(+${EXTRA})`)]], ["ranks", t("Winner"), t("Most souvenir photos win. Equal photos: more coins."), ["#trophy", "=", "#camera", ">", "#coin"]]];
type Tab = "Basics" | "Spaces" | "Cards" | "Odds";
export function help(root: HTMLElement, tab: Tab = "Basics") {
  const pages: Record<Tab, () => Child[]> = {
    Basics: () => [h("ul", { class: "rules" }, ...RULES().map(([g, a, b, say]) => line(g, a, b, ...say))), pay(), h("p", { class: "row looks" }, pict(t("Drag to look around, pinch or scroll to zoom. Tap the small map to see the whole globe."), "#hand", "@swap", "#globe"), btn("second", () => { m.remove(); tutorial(root); }, [ic("play"), t("Tutorial")])), read(...RULES().map(([, a, b]) => [a, b] as [string, string]), [t("Mini-game prizes"), t("Ties get the same, and the next place is skipped.")])],
    Spaces: () => [h("ul", { class: "spaces" }, ...KINDS.map(row), line("hot", t("Hot spot"), t("A country that glows, with a red sign and a pillar of light."), "@coin", "−" + PHOTO_COST, ">", "@camera")), h("ul", { class: "rules" }, line("plane", t("Airports"), AIRPORTS.map(placeName).join(", "), h("em", {}, AIRPORTS.map(placeName).join(" · "))), line("ferry", t("Seaports"), SEAPORTS.map(placeName).join(", "), h("em", {}, SEAPORTS.map(placeName).join(" · ")))), read(...KINDS.map((k) => [t(KIND[k].label), kindText(k)] as [string, string]), ...THEMES.map((x) => [t(x.name), t("In each of the 12 countries.")] as [string, string]))],
    Cards: () => [h("ul", { class: "rules vehs" }, h("li", {}, cardBack(), h("span", {}, does(1)), chip("coin", "0", "go")), ...VEHICLES.map((v) => h("li", {}, cardPic(v), h("span", {}, does(v)), chip("coin", String(VEHICLE[v].price), "pay")))), h("p", { class: "note" }, pict(t("You pay in the shop. Playing the card is free. You start with the cards 1, 1, 2, 2 and 3."), "@start", ">", "@card", "1·1·2·2·3")), read([t("Cards"), t("Walking cards lie face down: 1, 2 or 3 spaces. You see the number when you play one. Vehicle cards lie face up.")], ...VEHICLES.map((v) => [t(VEHICLE[v].name), t(VEHICLE[v].note)] as [string, string]), [t("Shop"), t("You pay in the shop. Playing the card is free. You start with the cards 1, 1, 2, 2 and 3.")])],
    Odds: () => { const P = (n: number) => pct(1 / n), C: [string, Tok[], string][] = [[t("New face-down card") + ": 1 / 2 / 3", ["@card", "1 · 2 · 3"], P(3)], [t("Express train") + ": 4 / 5 / 6", ["@train", "4 · 5 · 6"], P(3)], [t("Hot-air balloon") + ": 3–8", ["@balloon", "3 – 8"], P(6)], [t("Vehicle card at START, in a shop, in a surprise"), ["@start", "@market", "@chance", ">", "@card"], P(VEHICLES.length)], [t("Odd job"), ["@coin", `+${payRange().a} – ${payRange().b}`], P(JOBS.length)], [t("Surprise"), ["@chance", `1/${SURPRISES.length}`], P(SURPRISES.length)]];
      return [h("table", { class: "chance", "aria-label": t("These are the real chances used by the game.") }, h("tbody", {}, ...C.map(([a, say, b]) => h("tr", {}, h("th", { scope: "row" }, pict(a, ...say)), h("td", { "aria-label": t("{n} each", { n: b }) }, b))))), h("ul", { class: "fxs", "aria-label": t("All surprises") }, ...SURPRISES.map((x) => h("li", { class: x.good ? "good" : "bad" }, effect(x.id, `${t(x.title)}. ${t(x.text, { n: [4, 3, 2].map(giftOf).join(" / ") })}`, [4, 3, 2].map(giftOf).join("/"))))), read([t("Odds"), t("These are the real chances used by the game.")], ...C.map(([a, , b]) => [a, t("{n} each", { n: b })] as [string, string]), ...SURPRISES.map((x) => [t(x.title), t(x.text, { n: [4, 3, 2].map(giftOf).join(" / ") })] as [string, string]), [t("All surprises"), t("Three numbers = with 4, 3 or 2 travelers.")])]; },
  };
  const { m, redraw } = sheet(root, t("How to play"), "how", (b) => { b.append(h("div", { class: "tabs" }, ...(Object.keys(pages) as Tab[]).map((k) => btn("tab text", () => { tab = k; redraw(); }, [t(k)], { "aria-pressed": String(k === tab), style: "--m:#457176" }))), ...pages[tab]().filter((x): x is Node => !!x)); }); return m;
}

/** Five pictures. Can be skipped at any time and read again from Help or the title. */
export function tutorial(root: HTMLElement, done: () => void = () => {}) {
  let i = 0; const art = (...x: Tok[]) => h("div", { class: "tut-art" }, pict("", ...x)), cards = h("div", { class: "tut-art" }, cardBack(), cardBack(), cardPic(3), cardPic("train"));
  const pages: [string, string, HTMLElement][] = [
    [t("Most photos win!"), t("Travel the world and take souvenir photos. After {n} rounds, most photos win.", { n: ROUNDS }), art("#globe", ">", "#camera", ">", "#trophy")],
    [t("Win coins"), t("Every round starts with one. The better your place, the more coins: {a} for the winner, who also goes first.", { a: MINI_PAY[0] }), art("#die5", ">", "#coin", "+" + MINI_PAY[0])],
    [t("Pick 1 card"), t("Walking cards lie face down: 1, 2 or 3 spaces. Vehicle cards are open. At a fork you choose the road."), cards],
    [t("Take a photo"), t("Three countries glow. End your move there and pay {n} coins for a photo.", { n: PHOTO_COST }), art("#sign", "#coin", "−" + PHOTO_COST, ">", "#camera")],
    [t("Take a shortcut"), t("Airports and seaports are linked: {n} for a jump. Shops, train spaces and START have vehicle cards.", { n: num(JUMP_COST, "coin") }), art("#g:plane", "#g:ferry", "#coin", "−" + JUMP_COST)],
  ];
  const end = () => { saved.see("tutorial"); m.remove(); done(); }, body = h("div", { class: "tut", "aria-live": "polite" }), m = modal(root, t("Tutorial"), "tutorial", body);
  const draw = () => { const [a, b, pic] = pages[i], last = i === pages.length - 1; body.replaceChildren(h("header", {}, h("small", {}, `${i + 1}/${pages.length}`), btn("link skip", end, [t(last ? "Close" : "Skip")], { "data-close": true })), pic, h("h2", {}, a), h("p", { class: "sr" }, b), h("div", { class: "dots", "aria-hidden": "true" }, ...pages.map((_, k) => h("i", { class: k === i ? "on" : "" }))), h("div", { class: "row" }, i ? btn("second", () => { i--; draw(); }, [icon.arrow(-90)], { "aria-label": t("Back") }) : null, btn("main", () => { if (last) end(); else { i++; draw(); } }, [t(last ? "OK" : "Next")]))); body.querySelector<HTMLElement>(".main")!.focus({ preventScroll: true }); }; draw(); return m;
}
