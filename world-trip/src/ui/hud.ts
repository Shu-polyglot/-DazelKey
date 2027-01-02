import { AIRPORTS, BOARD, leadsTo, linksAt, NEXT, PATHS, placeId, SEAPORTS, walk } from "../core/board.ts";
import { canPhoto, EXTRA, exits, JUMP_COST, PHOTO_COST, ROUNDS, standing, targets } from "../core/game.ts";
import { miniOf } from "../core/mini.ts";
import type { Action, Card, GameState, Mode, Player } from "../core/types.ts";
import { isGold, isVehicle, VEHICLE } from "../core/vehicles.ts";
import { photoOf, SOUVENIRS, THEMES } from "../core/world.ts";
import { num, t } from "../i18n.ts";
import { minis } from "../store.ts";
import { flagImg, hasFlag } from "../view/flags.ts";
import { flatMap } from "../view/land.ts";
import { BRANCH, KIND, type Glyph } from "../view/look.ts";
import { CHARA } from "../view/travelers.ts";
import { sfx, soundOn, toggle } from "../audio.ts";
import type { Look } from "../characters.ts";
import { CARD_ICON, cardBack, cardFace, cardName, cardPic, cardStyle, rare } from "./cards.ts";
import { h, ic, icon, type Child } from "./dom.ts";
import type { Rival } from "../mini/index.ts";
import { chip, help } from "./guide.ts";
import { L, miniList } from "./minigame.ts";
import { flipBook } from "./book.ts";
import { prop } from "./prop.ts";
import { btn, modal, sheet, toast } from "./modal.ts";
import { lookOf, nameOf, placeName, turnOf } from "./names.ts";
import { does, pict } from "./pict.ts";
import { whereIs } from "./where.ts";

/** What has been replayed on screen so far, not the live game state */
export interface Shown { coins: number; photos: string[]; hand: Card[]; ticket: boolean; wins: number; pos: number }
export interface Pictures { faces: string[]; sight: (key: string) => string; goods: (id: string) => string; podium: (who: { chara: number; look?: Look }[], ranks: number[]) => string; snap: (chara: number, id: string, look?: Look) => string; portrait: (look: Look) => string }
/** What the buttons can ask the 3D view to do */
export interface Wish { hurry: () => void; ends: (n: number[] | null) => void; ride: (mode: Mode, to: string[] | null) => void; look: (key: string | number | null) => void; map: (on: boolean) => void; speed: () => boolean; quit: () => void; /** tells the others; only when people play together over the net */ react?: (e: string) => void }
type Send = (a: Action) => void;
/** Reactions are little models: what they show, and how they are read out */
export const REACT: [string, string][] = [["clap", "Bravo!"], ["laugh", "Haha!"], ["shock", "Oh no!"], ["cry", "Sniff…"], ["fire", "On fire!"], ["please", "Please!"]];
const tint = (p: Player) => CHARA[p.chara].color;
/** What a souvenir photo shows */
export const souvenirName = (id: string) => { const q = photoOf(id); return t(SOUVENIRS[q.key][q.theme]); };

export class Hud {
  private root: HTMLElement; private pic: Pictures; private wish: Wish; private players: Player[] = []; private cards: HTMLElement[] = []; shown: Shown[] = []; private active = 0; private seats: readonly number[] = [];
  /* Top left: who plays, photos and coins, round. Right: the three hot spots. Bottom: what to do, the cards, the order of play. Bottom right: the small map. */
  private banner = h("div", { class: "banner", role: "status" }); private stats = h("div", { class: "stats" }); private round = h("div", { class: "round" }); private tl = h("div", { class: "tl" }); private tool = btn("tool", () => this.menu(), [icon.menu()], { "data-link": "menu", "aria-label": t("Menu") });
  private spots = h("div", { class: "spots", "aria-label": t("Hot spots") }); private field = h("div", { class: "field" }); private dock = h("section", { class: "dock", "aria-label": t("Your choices") }); private top = h("div", { class: "order", "aria-label": t("Turn order") }); private bottom = h("div", { class: "bottom" }); private canvas = document.createElement("canvas"); private plate = btn("chart", () => this.map(!this.mapOn), []); private count = h("div", { class: "count", "aria-hidden": "true" });
  private arrows: { b: HTMLElement; to: number; bar: HTMLElement | null }[] = []; private keep: (() => void) | null = null; private mapOn = false; private fast = false; onLayout: (l: number, t: number, r: number, b: number) => void = () => {}; private ro: ResizeObserver;
  constructor(root: HTMLElement, pic: Pictures, wish: Wish) { this.root = root; this.pic = pic; this.wish = wish; this.tl.append(this.banner, h("div", { class: "under" }, this.stats, this.round)); this.canvas.width = 320; this.canvas.height = 160; this.field.append(this.count); this.bottom.append(this.dock, this.top); this.ro = new ResizeObserver(() => this.layout()); addEventListener("resize", this.relayout); }
  /** The person the bars talk about: whoever plays now, or played last on this device */
  private me = 0; focus() { return this.me; }
  face(p: number) { const l = lookOf(this.players[p]); return l ? this.pic.portrait(l) : this.pic.faces[this.players[p].chara]; }
  private img(p: number, cls = "") { return h("img", { src: this.face(p), alt: "", class: cls || undefined }); }
  private relayout = () => this.layout();
  free() { this.ro.disconnect(); removeEventListener("resize", this.relayout); }
  mount(s: GameState, shown: Shown[], seats: readonly number[]) {
    this.players = s.players; this.shown = shown; this.seats = seats; this.me = seats[0] ?? 0; this.active = this.me; this.cards = s.players.map((p) => btn("who", () => this.ranks(), [h("i", { class: "no" }, ""), this.img(p.id), h("span", { class: "tx" }, h("b", { class: "nm" }, nameOf(p)), h("span", { class: "co" }, h("span", { class: "ph" }, ic("camera"), h("i", {}, "0")), h("span", { class: "cn" }, ic("coin"), h("i", {}, "0"))))], { style: `--c:${tint(p)}`, "data-seat": p.id }));
    this.root.replaceChildren(this.field, this.tl, this.tool, this.spots, this.plate, this.bottom); this.ro.observe(this.bottom); this.ro.observe(this.tl); s.players.forEach((p) => this.refresh(p.id)); this.order(s.order); this.layout();
  }
  /** Tells the camera which part of the screen is free */
  private layout() { const d = this.bottom.getBoundingClientRect(), g = this.tl.getBoundingClientRect(), W = innerWidth, H = innerHeight, tall = H > W; if (!d.width) return; this.root.style.setProperty("--sheet", `${Math.round(H - d.top)}px`); const T = tall ? g.bottom : 0, b = tall ? H - d.top : Math.min(H - d.top, H * 0.36); this.field.style.cssText = `left:0;top:${tall ? g.bottom : 0}px;right:0;bottom:${H - d.top}px`; this.onLayout(0, T, tall ? 0 : Math.min(120, W * 0.08), b); }
  /** Where the panels are, looked up a few times a second: no name on the globe goes under them */
  private zone: number[][] = []; private zoneAt = 0; zones() { const n = performance.now(); if (n - this.zoneAt > 220) { this.zoneAt = n; this.zone = [this.tl, this.tool, this.spots, this.plate, this.dock, this.top].map((e) => e.getBoundingClientRect()).filter((r) => r.width).map((r) => [r.left - 4, r.top - 4, r.right + 4, r.bottom + 4]); } return [...this.zone]; }
  private kick(e: Element | null) { if (!e) return; e.classList.remove("hit"); void (e as HTMLElement).offsetWidth; e.classList.add("hit"); }
  /** The travelers stand in the order in which they play this round */
  order(ids: number[]) { ids.forEach((i, k) => (this.cards[i].querySelector(".no")!.textContent = String(k + 1))); this.top.replaceChildren(...ids.map((i) => this.cards[i])); }
  /** show the numbers of a player, and give changed ones a little jump */
  refresh(p: number) {
    const v = this.shown[p], c = this.cards[p], put = (q: string, n: number) => { const e = c.querySelector(q)!; if (e.textContent !== String(n)) { e.textContent = String(n); this.kick(e.parentElement); } }; put(".cn i", v.coins); put(".ph i", v.photos.length); if (p === this.active) this.sum(); const R = standing(this.shown);
    this.cards.forEach((x, i) => { const w = this.shown[i]; x.setAttribute("aria-label", t("{name}: place {rank}, {photos}, {coins}", { name: nameOf(this.players[i]), rank: R[i], photos: num(w.photos.length, "photo"), coins: num(w.coins, "coin") })); });
  }
  private sum() { const v = this.shown[this.active]; this.stats.replaceChildren(h("span", { class: "stat" }, ic("camera"), h("b", {}, String(v.photos.length))), h("span", { class: "stat" }, ic("coin"), h("b", {}, String(v.coins)))); }
  /** The small map, and the name of the place under it */
  where(pos: number) { const c = BOARD[pos].place, [a, b] = whereIs(pos), n = c ? placeName(c.key) : a; if (!this.plate.childElementCount) this.plate.append(this.canvas, h("small", {})); this.plate.querySelector("small")!.textContent = c ? n : ""; this.plate.setAttribute("aria-label", `${n} · ${b}. ${t("Open the map")}`); this.hots(); this.paint(); }
  private static base: HTMLCanvasElement | null = null;
  /** All spaces, the hot spots and the travelers on a flat map */
  private paint() {
    const g = this.canvas.getContext("2d")!, W = 320, H = 160, P = (id: number): [number, number] => { const s = BOARD[id]; return [((s.lon + 180) / 360) * W, ((90 - s.lat) / 180) * H]; }; g.drawImage((Hud.base ??= flatMap(W, H)), 0, 0); g.strokeStyle = "rgba(247,243,234,.9)"; g.lineWidth = 1.6; for (const r of PATHS) for (let i = 1; i < r.ids.length; i++) { const [x, y] = P(r.ids[i - 1]), [X, Y] = P(r.ids[i]); if (Math.abs(x - X) < W / 2) { g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke(); } } void NEXT;
    const dot = (id: number, r: number, c: string, rim = "#F7F3EA") => { const [x, y] = P(id); g.beginPath(); g.arc(x, y, r + 2, 0, 7); g.fillStyle = rim; g.fill(); g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c; g.fill(); }; for (const k of AIRPORTS) dot(placeId(k), 3.5, KIND.airport.color); for (const k of SEAPORTS) dot(placeId(k), 3.5, KIND.seaport.color);  this.players.forEach((p) => p.id !== this.active && dot(this.shown[p.id].pos, 5, tint(p))); const a = this.players[this.active]; if (a) dot(this.shown[a.id].pos, 7, tint(a), "#28343A"); /* red map pins on the hot spots, the tip on the place */ for (const k of this.hotNow) { const [x, y] = P(placeId(k)); g.strokeStyle = "#3a1c10"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y - 14); g.stroke(); g.fillStyle = "#3a1c10"; g.beginPath(); g.arc(x + 5, y - 19, 9.5, 0, 7); g.fill(); g.fillStyle = "#D9372B"; g.beginPath(); g.arc(x + 5, y - 19, 7.8, 0, 7); g.fill(); g.fillStyle = "rgba(255,240,220,.8)"; g.beginPath(); g.arc(x + 2.6, y - 21.6, 2.4, 0, 7); g.fill(); }
  }
  hotNow: string[] = []; theme = 0;
  /** The three hot spots with flag, country and the spaces that are left for the traveler who plays now. A tap shows the place. */
  hots() { const v = this.shown[this.active]; if (!v) return; const near = Math.min(...this.hotNow.map((k) => walk(v.pos, placeId(k)))), T = THEMES[this.theme] ?? THEMES[0]; this.spots.replaceChildren(...(this.hotNow.length ? [h("header", {}, ic(T.icon), h("b", {}, t(T.name))), ...this.hotNow.map((k) => { const n = walk(v.pos, placeId(k)); return btn("spot" + (n === near ? " near" : ""), () => { this.map(true); this.wish.look(k); }, [flagImg(k), h("b", {}, placeName(k)), h("span", { class: "left" }, n ? h("strong", {}, String(n)) : null, ic(n ? "walk" : "stop"))], { "data-hot": k, "aria-label": `${t("Hot spot")}: ${placeName(k)}, ${num(n, "step")}` }); })] : [])); }
  setRound(round: number, final: boolean) { this.round.replaceChildren(ic("turn"), h("b", {}, final ? `+${round - ROUNDS}` : String(round)), h("i", {}, final ? `/${EXTRA}` : `/${ROUNDS}`)); this.round.setAttribute("aria-label", final ? t("Overtime round {n}", { n: round - ROUNDS }) : t("Round {n} of {all}", { n: round, all: ROUNDS })); }
  turn(p: number) { this.active = p; if (this.seats.includes(p)) this.me = p; this.cards.forEach((c, i) => c.classList.toggle("on", i === p)); const q = this.players[p]; this.root.style.setProperty("--me", tint(q)); this.banner.replaceChildren(this.img(p), h("b", {}, nameOf(q))); this.banner.setAttribute("aria-label", turnOf(q)); this.sum(); this.where(this.shown[p].pos); }
  /** The spaces that are left on this walk, huge */
  steps(n: number | null) { this.count.replaceChildren(...(n ? [h("b", {}, String(n)), ic("walk")] : [])); this.count.classList.toggle("on", !!n); if (n) this.kick(this.count); }
  /** The card that is played: a face-down card turns over first */
  played(c: Card | null) { const old = this.field.querySelector(".playedc"); if (old) { old.classList.add("gone"); setTimeout(() => old.remove(), 520); } if (c !== null) this.field.append(h("div", { class: "playedc" + (isVehicle(c) ? "" : " flip") + (isGold(c) ? " golden" : ""), role: "status", "aria-label": cardName(c) }, h("div", { class: "turner" }, h("i", { class: "turnin" }, ...(isVehicle(c) ? [] : [cardBack("big")]), ...[-4, -2, 0, 2].map((z) => h("i", { class: "edge", style: `transform:translateZ(${z}px)` })), cardPic(c, "big"))))); }
  /** Coins that come and go, huge, in the middle of the picture */
  pops(list: { p: number; d: number }[]) { this.field.querySelector(".pops")?.remove(); const one = list.length === 1; if (list.length) this.field.append(h("div", { class: "pops" + (one ? " one" : ""), role: "status" }, ...list.map(({ p, d }) => h("div", { class: "popc " + (d > 0 ? "up" : "down") }, this.img(p), h("strong", {}, (d > 0 ? "+" : "−") + Math.abs(d)), ic("coin"), one ? h("small", {}, `${this.shown[p].coins - d} → ${this.shown[p].coins}`) : null)))); }
  /** Only the picture of the world, for the flight at the start */
  quiet(on: boolean, text?: Node) { this.root.classList.toggle("quiet", on); this.root.querySelector(".cap")?.remove(); if (on && text) this.root.append(h("p", { class: "cap" }, text)); this.layout(); }

  /* ---- dock ---- */
  private set(cls: string, ...kids: Child[]) { this.clearArrows(); this.dock.className = "dock " + cls; const K = kids.filter((x): x is HTMLElement => !!x), top = K[0]?.classList.contains("bubble") ? K.shift()! : null; this.dock.replaceChildren(...(top ? [top] : []), ...(K.length ? [h("div", { class: "body" }, ...K)] : [])); this.dock.scrollTop = 0; }
  /** The speech bubble: a word or two and a picture. A text is only read out, a picture is shown. */
  private bubble(title: string | null, text: string | HTMLElement | null, ...right: Child[]) { return h("header", { class: "bubble" }, h("i", { class: "host", "aria-hidden": "true" }), h("div", {}, title ? h("h2", {}, title) : null, text ? h("p", { class: typeof text === "string" ? "sr" : "next" }, text) : null), right.some(Boolean) ? h("span", { class: "right" }, ...right) : null); }
  /** While the game is moving: who, and what they do. For the computer the button makes this turn go faster. */
  busy(p: Player, text: string) { const cpu = !this.seats.includes(p.id); this.show(() => this.set("idle", h("header", { class: "bubble" }, h("div", {}, h("p", { class: "doing", role: "status", "aria-label": `${nameOf(p)}: ${text}` }, h("b", {}, nameOf(p)), h("i", { class: "wait", "aria-hidden": "true" }, h("i"), h("i"), h("i"))))), cpu && this.wish.react ? h("div", { class: "act" }, btn("second react", () => this.reactions(), [prop("laugh"), prop("clap")], { "aria-label": t("Send a reaction") })) : cpu ? h("div", { class: "act" }, btn("second hurry", () => this.wish.hurry(), [ic("play"), ic("play")], { "aria-label": t("Faster") })) : null)); }
  private show(f: () => void) { this.keep = f; if (!this.mapOn) f(); }

  /** One card per turn: pick it, see where it can lead, then go. Walking cards show only their back. */
  move(s: GameState, send: Send) { this.show(() => this.drawMove(s, send)); }
  private drawMove(s: GameState, send: Send) {
    const p = s.players[s.turn], shoot = canPhoto(s), hand = h("div", { class: "hand deal", role: "group", "aria-label": t("Your cards") }), sub = h("div", { class: "sub" }), main = btn("main", () => { if (a) { this.wish.ends(null); send(a); } }, []) as HTMLButtonElement; let sel = -1, a: Action | null = null; const bar = h("div", { class: "act" }, main); this.wish.ends([]);
    const draw = (n?: number, to?: string) => {
      hand.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-pressed", String(i === sel))); a = null; sub.replaceChildren(); bar.hidden = sel < 0; if (sel < 0) return; const c = p.hand[sel]; let label = "", face: Child[] = [];
      if (!isVehicle(c)) { a = { type: "card", i: sel }; label = t("Turn it over and go"); face = [ic("walk"), t("Go")]; this.wish.ends([1, 2, 3]); }
      else { const V = VEHICLE[c]; sub.append(h("p", { class: "note" }, does(c)));
        if (c === "plane" || c === "coach") { const T = targets(s, c); sub.append(h("div", { class: "dests" }, ...T.map((k) => btn("dest" + (s.hot.includes(k) ? " hotd" : ""), () => draw(undefined, k), [hasFlag(k) ? flagImg(k) : null, placeName(k)], { "aria-pressed": String(k === to), "data-to": k })))); if (to) { a = { type: "card", i: sel, to }; label = t("Go to {n}", { n: placeName(to) }); face = [ic(c === "plane" ? "plane" : "coach"), t("Go")]; this.wish.ride(c === "plane" ? "plane" : "bus", [to]); } else { label = t("Choose where to go"); face = [ic("stop"), "?"]; this.wish.ride(c === "plane" ? "plane" : "bus", T); } }
        else if (V.steps && V.steps.length > 1) { sub.append(h("div", { class: "picks" }, ...V.steps.map((k) => btn("pickn", () => draw(k), [String(k)], { "aria-pressed": String(k === n), "aria-label": num(k, "step") })))); if (n) { a = { type: "card", i: sel, n }; label = t("Move {n}", { n }); face = [ic("walk"), String(n)]; this.wish.ends([n]); } else { label = t("Choose the steps"); face = [ic("walk"), "?"]; this.wish.ends(V.steps); } }
        else { a = { type: "card", i: sel }; label = V.steps ? t("Move {n}", { n: V.steps[0] }) : t("Set off"); face = V.steps ? [ic("walk"), String(V.steps[0])] : [ic(CARD_ICON[c]), t("Go")]; this.wish.ends(V.steps ?? Array.from({ length: V.lot![1] - V.lot![0] + 1 }, (_, i) => V.lot![0] + i)); } }
      main.disabled = !a; main.setAttribute("aria-label", label); main.replaceChildren(...(face as Node[]));
    };
    hand.append(...p.hand.map((c, i) => btn("card" + (isVehicle(c) ? " veh" : " back"), () => { if (sel === i && a) { main.click(); return; } if (sel !== i) { sel = i; sfx.lift(); draw(); } }, [h("i", { class: "k3" + (isGold(c) ? " gold" : ""), style: cardFace(isVehicle(c) ? c : null) })], { style: `--i:${i - (p.hand.length - 1) / 2};--n:${i}`, "aria-label": isVehicle(c) ? cardName(c) : t("Face-down card: 1, 2 or 3 steps"), "data-card": isVehicle(c) ? c : "back", "aria-pressed": "false" })));
    this.set("move", this.bubble(t("Pick 1"), shoot ? null : t("Tap to see where it leads. Tap again to play it."), h("span", { class: "chip ink" }, ic("card"))), shoot ? btn("photo", () => { this.wish.ends(null); send({ type: "photo", yes: true }); }, [ic("camera"), h("b", {}, t("Shoot")), this.fee(p)], { "aria-label": `${t("Take the photo first")}. ${t("You still play a card after it.")}` }) : null, hand, sub, bar); draw();
  }
  private fee(p: Player) { return p.ticket ? chip("coin", "0", "go") : chip("coin", "−" + PHOTO_COST, "pay"); }
  /** At a hot spot */
  photo(s: GameState, send: Send) { this.show(() => { const p = s.players[s.turn], k = BOARD[p.pos].place!.key; this.set("offer photoq", this.bubble(null, pict(`${t("Take a souvenir photo?")} ${placeName(k)}: ${t(SOUVENIRS[k][s.theme])}`, h("img", { class: "goodie", src: this.pic.goods(`${k}.${s.theme}`), alt: "" }), ">", "#camera"), this.fee(p)), h("div", { class: "act" }, btn("second", () => send({ type: "photo", yes: false }), [ic("cross"), t("Skip")], { "aria-label": t("Not now") }), btn("main", () => send({ type: "photo", yes: true }), [ic("camera"), t("Shoot")], { "aria-label": t("Take the photo") }))); }); }
  /** In a port: one jump along a line, for a few coins */
  port(s: GameState, send: Send) {
    this.show(() => { const p = s.players[s.turn], air = BOARD[p.pos].kind === "airport", list = h("div", { class: "dests two" }), main = btn("main", () => { if (to) send({ type: "jump", to }); }, []) as HTMLButtonElement, L0 = linksAt(p.pos); let to: string | null = null;
      const draw = () => { list.replaceChildren(...L0.map((l) => { const d = Math.min(...s.hot.map((x) => walk(placeId(l.to), placeId(x)))); return btn("dest port-" + l.mode, () => { to = l.to; this.wish.ride(l.mode, [l.to]); draw(); }, [ic(l.mode), h("span", {}, placeName(l.to), h("small", { "aria-label": t("hot spot: {n}", { n: num(d, "step") }) }, ic("hot"), String(d), ic("walk")))], { "aria-pressed": String(l.to === to), "data-to": l.to }); })); main.disabled = !to; main.setAttribute("aria-label", to ? t("Go to {n}", { n: placeName(to) }) : t("Choose where to go")); main.replaceChildren(ic(air ? "plane" : "ferry"), t("Go")); };
      this.set("offer port", this.bubble(t("Ride?"), t("Jump to another port for {n} coins, or stay here.", { n: JUMP_COST }), chip("coin", "−" + JUMP_COST, "pay")), list, h("div", { class: "act" }, btn("second", () => send({ type: "jump", to: null }), [ic("cross"), t("Stay")], { "aria-label": t("Stay here") }), main)); draw(); this.wish.ride(L0[0].mode, L0.map((l) => l.to)); });
  }
  shop(s: GameState, send: Send) {
    const p = s.players[s.turn]; this.wares("offer shop", t("Buy 1?"), t("Tap a card to see what it does."), s.goods.map((g) => { const V = VEHICLE[g], no = V.price > p.coins; return { pic: h("i", { class: "k3" + (isGold(g) ? " gold" : ""), style: cardFace(g) }), name: t(V.name), note: isGold(g) ? h("span", {}, rare(g), does(g)) : does(g), tag: chip("coin", String(V.price), no ? "bad" : "pay"), off: no, more: { "data-good": g } }; }), (i) => [ic("coin"), "−" + VEHICLE[s.goods[i]].price], (i) => send({ type: "buy", i }), chip("coin", String(p.coins), "gold"), btn("second", () => send({ type: "buy", i: null }), [ic("cross"), t("Skip")], { "aria-label": t("Buy nothing") }));
  }
  /** From round 8 on, last place picks the mini-game */
  pick(s: GameState, send: Send) {
    const p = s.players[s.turn]; this.wares("offer pick", t("Pick 1"), t("Last place chooses: {n}", { n: nameOf(p) }), s.offer.map((id) => { const g = miniOf(id); return { pic: prop("trophy"), name: L(g.name), note: h("span", { class: "short" }, L(g.short)), title: true, tag: null, off: false, more: { "data-mini": id } }; }), () => [ic("play"), t("Play")], (i) => send({ type: "pick", i }), null, null);
  }
  /** Three things side by side: the first tap shows what one does, the second tap (or the button) takes it */
  private wares(cls: string, title: string, hint: string, W: { pic: HTMLElement; name: string; note: HTMLElement; title?: boolean; tag: HTMLElement | null; off: boolean; more: Record<string, unknown> }[], label: (i: number) => Child[], take: (i: number) => void, right: HTMLElement | null, no: HTMLElement | null) {
    this.show(() => { let sel = -1; const top = h("div", { class: "top" }), main = btn("main", () => take(sel), []), B = W.map((w, i) => btn("answer ware" + (w.off ? " poor" : ""), () => { if (sel === i && !w.off) { take(i); return; } sel = i; sfx.lift(); draw(); }, [w.pic, w.title ? h("b", {}, w.name) : null, w.tag], { "aria-label": w.name, ...w.more })), draw = () => { B.forEach((b, i) => b.setAttribute("aria-pressed", String(i === sel))); top.replaceChildren(this.bubble(sel < 0 ? title : W[sel].title ? W[sel].name : null, sel < 0 ? hint : W[sel].note, sel >= 0 && W[sel].off ? h("span", { class: "chip bad", role: "img", "aria-label": t("Not enough coins.") }, ic("cross"), ic("coin")) : right)); main.hidden = sel < 0 || W[sel].off; if (sel >= 0) main.replaceChildren(...(label(sel) as Node[])); }; draw(); this.set(cls, top, h("div", { class: "goods three" }, ...B), h("div", { class: "act" }, no, main)); });
  }
  /** One button per road. The dots on the globe, the button on the next space and the one in the list have the same color. */
  fork(s: GameState, send: Send) {
    this.show(() => {
      const p = s.players[s.turn], w = s.walk!, hot = [...s.hot].sort((x, y) => walk(p.pos, placeId(x)) - walk(p.pos, placeId(y)))[0], here = walk(p.pos, placeId(hot)), E = exits(s).map((to, i) => ({ to, i, end: leadsTo(p.pos, to) }));
      this.set("fork", this.bubble(t("Which way?"), null, h("span", { class: "chip ink", "aria-label": t("{n} left", { n: num(w.left, "step") }) }, ic("walk"), String(w.left))), h("div", { class: "ways" }, ...E.map((e) => btn("way", () => send({ type: "go", to: e.to }), [h("i", { class: "ar", style: `--b:${BRANCH[e.i % 6]}` }, icon.arrow(0)), h("span", {}, h("b", {}, placeName(e.end.place.key)), h("small", { "aria-label": num(e.end.steps, "step") }, ic("walk"), String(e.end.steps), here && 1 + walk(e.to, placeId(hot)) === here ? h("u", { "aria-label": t("to {n}", { n: placeName(hot) }) }, icon.arrow(90), flagImg(hot)) : null)), s.hot.includes(e.end.place.key) ? h("i", { class: "bd hot", title: t("Hot spot") }, ic("hot")) : null], { "data-way": e.to }))));
      this.arrows = E.map((e) => { const b = btn("arrow", () => send({ type: "go", to: e.to }), [icon.arrow(0)], { style: `--b:${BRANCH[e.i % 6]}`, "aria-label": t("Go to {n}", { n: placeName(e.end.place.key) }) }); this.field.append(b); return { b, to: e.to, bar: this.dock.querySelector(`[data-way="${e.to}"] .ar svg`) as HTMLElement | null }; });
    });
  }
  /** Keeps the arrows on the next space of every road; at = screen position of a space */
  ringArrows(at: (id: number) => [number, number], me: number) { if (!this.arrows.length) return; const f = this.field.getBoundingClientRect(), [x0, y0] = at(me), done: number[][] = []; for (const { b, to, bar } of this.arrows) { let [x, y] = at(to); const a = (Math.atan2(x - x0, -(y - y0)) * 180) / Math.PI; x = Math.max(28, Math.min(f.width - 28, x - f.left)); y = Math.max(28, Math.min(f.height - 28, y - f.top)); for (let i = 0; i < 6; i++) for (const [p, q] of done) { const d = Math.hypot(x - p, y - q); if (d < 54) { const k = (54 - d) / (d || 1); x += (x - p || 1) * k; y += (y - q) * k; } } done.push([x, y]); b.style.transform = `translate(${x - 26}px,${y - 26}px)`; for (const s of [b.querySelector("svg"), bar]) if (s) (s as unknown as HTMLElement).style.transform = `rotate(${a}deg)`; } }
  private clearArrows() { for (const { b } of this.arrows) b.remove(); this.arrows = []; }

  /* ---- map ---- */
  map(on: boolean) {
    if (on === this.mapOn) return; this.mapOn = on; this.clearArrows(); this.wish.map(on); if (!on) { this.keep?.(); return; } const me = this.shown[this.active];
    this.set("map", this.bubble(null, pict(t("Drag to turn the globe."), "#hand", "@swap", "#globe"), btn("back", () => this.map(false), [icon.close()], { "aria-label": t("Close map") })), h("div", { class: "dests" }, ...this.hotNow.map((k) => btn("dest hotd", () => this.wish.look(k), [flagImg(k), placeName(k), h("small", {}, String(walk(me.pos, placeId(k))))])), ...this.players.map((p) => btn("dest", () => this.wish.look(p.id), [this.img(p.id), nameOf(p)]))), h("div", { class: "act" }, btn("main", () => this.map(false), [ic("play"), t("Back")], { "aria-label": t("Back to the game") })));
  }

  /* ---- album, menu ---- */
  private album(who: number) {
    this.root.querySelector(".modal")?.remove(); const v = this.shown[who], p = this.players[who], n = v.photos.length, m = modal(this.root, t("Photo album"), "album", h("header", {}, h("h2", {}, t("Photo album")), btn("back", () => m.remove(), [icon.close()], { "aria-label": t("Close album"), "data-close": true })), h("div", { class: "tabs" }, ...this.players.map((q) => btn("tab face", () => this.album(q.id), [this.img(q.id), h("b", {}, nameOf(q)), h("small", {}, ic("camera"), String(this.shown[q.id].photos.length))], { style: `--m:${tint(q)}`, "aria-pressed": String(q.id === who) }))),
      n ? flipBook(v.photos.map((k) => () => { const q = photoOf(k); return h("figure", { class: "shot" }, h("img", { src: this.pic.snap(p.chara, k, lookOf(p)), alt: t("{name} at {place}", { name: nameOf(p), place: placeName(q.key) }) }), h("figcaption", {}, h("b", {}, placeName(q.key)))); }), n - 1) : h("p", { class: "nophoto" }, pict(t("No photos yet. Stop at a hot spot and take one for {n} coins.", { n: PHOTO_COST }), "@hot", "@coin", "−" + PHOTO_COST, ">", "#camera")));
  }
  private menu() {
    // three switches: a picture and its state
    const sw = (name: string, look: () => [Glyph, string, boolean], f: () => void) => { const b = btn("sw", () => { f(); draw(); }, []), draw = () => { const [g, s, on] = look(); b.replaceChildren(ic(g), ...(s ? [h("em", {}, s)] : [])); b.setAttribute("aria-label", `${t(name)}: ${s || t(on ? "On" : "Off")}`); b.setAttribute("aria-pressed", String(on)); }; draw(); return b; };
    const link = (id: string, name: string, g: string, f: () => void) => btn("cell", () => { m.remove(); f(); }, [prop(g), h("span", {}, t(name))], { "data-link": id });
    const m = modal(this.root, t("Menu"), "menu", h("header", {}, h("div", { class: "sws" }, sw(t("Sound"), () => [soundOn() ? "sound" : "mute", "", soundOn()], () => { toggle(); }), sw(t("Speed"), () => ["play", this.fast ? "×2" : "×1", this.fast], () => { this.fast = this.wish.speed(); }), this.wish.react ? "" : sw(t("Mini-games"), () => ["die", t(minis.auto() ? "Auto" : "Play"), !minis.auto()], () => { minis.setAuto(!minis.auto()); })), btn("back", () => m.remove(), [icon.close()], { "aria-label": t("Keep playing"), "data-close": true })),
      h("div", { class: "cells" }, link("map", "Map", "globe", () => this.map(true)), link("ranks", "Standings", "podium", () => this.ranks()), link("album", "Album", "album", () => this.album(this.focus())), link("react", "React", "laugh", () => this.reactions()), link("minis", "Games", "die5", () => miniList(this.root, () => this.rivals())), link("help", "Rules", "ask", () => help(this.root)),
        link("leave", "Leave", "g:home", () => { const q = modal(this.root, t("Leave the game"), "", h("h2", {}, t("Go back to the title?")), h("p", { class: "note" }, pict(t(this.wish.react ? "The computer plays for you until you come back with the code of the room." : "This trip is saved on this device. You can continue it from the title."), this.wish.react ? "@person" : "#suitcase", ...(this.wish.react ? ["@swap", ic("robot")] : [icon.check()]))), h("div", { class: "row" }, btn("second", () => q.remove(), [ic("cross"), t("Stay")], { "data-close": true }), btn("main", () => this.wish.quit(), [ic("home"), t("Leave")]))); })));
  }
  /** everybody in this trip, as they take part in a mini-game */
  rivals(): Rival[] { return this.players.map((p, i) => ({ name: nameOf(p), face: this.face(i), color: tint(p), chara: p.chara, look: lookOf(p), human: p.kind === "human" })); }

  /* ---- standings and the race ---- */
  private ranks() {
    sheet(this.root, t("Live standings"), "ranks", (b) => { const R = standing(this.shown), order = this.players.map((p) => p.id).sort((x, y) => R[x] - R[y] || x - y), H = this.hotNow, D = H.map((k) => this.shown.map((v) => walk(v.pos, placeId(k))));
      b.append(h("p", { class: "lead" }, pict(t("Most souvenir photos win. Equal photos: more coins."), "#trophy", "=", "#camera", ">", "#coin")), h("ol", { class: "book" }, ...order.map((i) => { const v = this.shown[i], p = this.players[i], down = v.hand.filter((c) => !isVehicle(c)).length; return h("li", { style: `--c:${tint(p)}`, "data-seat": i }, h("b", {}, String(R[i])), this.img(i), h("span", {}, nameOf(p), h("small", {}, ic("coin"), String(v.coins)), h("span", { class: "minis" }, ...v.hand.map((c) => (isVehicle(c) ? h("i", { class: "mc", style: cardStyle(c), title: cardName(c) }, ic(CARD_ICON[c])) : null)), down ? h("i", { class: "mc down" }, `×${down}`) : null, v.ticket ? chip("camera", "0", "go") : null)), h("strong", {}, ic("camera"), String(v.photos.length))); })),
        h("div", { class: "scroll", role: "group", "aria-label": `${t("Race to the hot spots")}. ${t("Steps on foot from where each traveler is now. Ports can be quicker.")}` }, h("table", { class: "ledger race" }, h("thead", {}, h("tr", {}, h("th", { "aria-label": t("Hot spot") }, ic("hot"), ic("walk")), ...order.map((i) => h("th", { scope: "col", "aria-label": nameOf(this.players[i]) }, this.img(i))))), h("tbody", {}, ...H.map((k, j) => h("tr", {}, h("th", { scope: "row" }, flagImg(k), placeName(k)), ...order.map((i) => h("td", { class: D[j][i] === Math.min(...D[j]) ? "best" : "" }, D[j][i] ? String(D[j][i]) : icon.check())))))))); });
  }

  /* ---- the others over the net ---- */
  /** Whoever is away is moved by the computer until they come back */
  away(L: boolean[]) { L.forEach((on, i) => { const c = this.cards[i]; if (!c || c.classList.contains("gone") === on) return; c.classList.toggle("gone", on); toast(this.root, t(on ? "{n} lost the connection. The computer plays until they are back." : "{n} is back!", { n: nameOf(this.players[i]) })); }); }
  /** The own line is down */
  weak(on: boolean) { const old = this.root.querySelector(".netline"); if (!on) { old?.remove(); return; } if (!old) this.root.append(h("div", { class: "netline", role: "status" }, t("Connecting again…"))); }
  hint(text: string) { toast(this.root, text); }

  /* ---- reactions ---- */
  private reactions() { const m = modal(this.root, t("Send a reaction"), "", h("h2", { class: "sr" }, t("Send a reaction")), h("div", { class: "emoji" }, ...REACT.map(([e, name]) => btn("", () => { m.remove(); this.react(this.me, e); if (this.wish.react) { this.wish.react(e); return; } const C = this.players.filter((p) => p.kind === "cpu"); if (C.length) setTimeout(() => this.react(C[Math.floor(Math.random() * C.length)].id, REACT[Math.floor(Math.random() * REACT.length)][0]), 700); }, [prop(e)], { "aria-label": t(name) }))), btn("link", () => m.remove(), [icon.close()], { "data-close": true, "aria-label": t("Close") })); }
  react(p: number, e: string) { const c = this.cards[p]; if (!c?.isConnected) return; c.querySelector(".bub")?.remove(); const b = h("span", { class: "bub", role: "status", "aria-label": `${nameOf(this.players[p])}: ${t(REACT.find((x) => x[0] === e)?.[1] ?? e)}` }, prop(e)); c.append(b); setTimeout(() => b.remove(), 2400); }

  photoPic(p: number, id: string) { return h("div", { class: "print" }, h("img", { class: "polaroid", src: this.pic.snap(this.players[p].chara, id, lookOf(this.players[p])), alt: souvenirName(id) }), h("span", {}, flagImg(photoOf(id).key), placeName(photoOf(id).key))); }
  sightPic(k: string) { return h("img", { class: "sight", src: this.pic.sight(k), alt: "" }); }
  facePic(p: number) { return h("img", { class: "face", src: this.face(p), alt: "" }); }
}
