import * as THREE from "three";
import { applause, chime, setMusic, sfx, sting, type Word } from "./audio.ts";
import { BOARD, leadsTo, NEXT, placeId, walk } from "./core/board.ts";
import { duelOf, exits, giftOf, EXTRA, JUMP_COST, MINI_PAY, PHOTO_COST, reachable, ROUNDS, standing } from "./core/game.ts";
import { jobOf } from "./core/jobs.ts";
import { miniOf } from "./core/mini.ts";
import { surpriseOf } from "./core/surprise.ts";
import type { Action, GameEvent, GameState, Result } from "./core/types.ts";
import { isGold, isVehicle, VEHICLE } from "./core/vehicles.ts";
import { photoOf, SOUVENIRS, THEMES } from "./core/world.ts";
import type { Session, Together } from "./session/session.ts";
import { show } from "./platform/play.ts";
import type { Look } from "./characters.ts";
import { PACE, resultTime, stepTime } from "./pace.ts";
import { cardName, cardPic, rare } from "./ui/cards.ts";
import { curtain, type Scene } from "./ui/curtain.ts";
import { h, ic, icon } from "./ui/dom.ts";
import { prop } from "./ui/prop.ts";
import { chip } from "./ui/guide.ts";
import { Hud, souvenirName, type Pictures, type Shown } from "./ui/hud.ts";
import { endScreen } from "./ui/end.ts";
import { L, lobby, result as scoreText, runMini } from "./ui/minigame.ts";
import { does, effect, medal, pict, prizeRow, type Tok } from "./ui/pict.ts";
import { isYou, lookOf, nameOf, placeName, turnOf } from "./ui/names.ts";
import { nth, num, t } from "./i18n.ts";
import { minis, trip } from "./store.ts";
import { BoardView, sightAt } from "./view/board.ts";
import { flagImg } from "./view/flags.ts";
import { SPOT, upright } from "./view/globe.ts";
import { BRANCH, type Glyph } from "./view/look.ts";
import { SHOT, type Shot, type Stage } from "./view/stage.ts";
import type { Tokens } from "./view/tokens.ts";
import { CHARA } from "./view/travelers.ts";
import { coinShape } from "./view/studio.ts";
/** One model for each kind of mini-game */
const VOICE: Partial<Record<string, Word>> = { mission: "intro", round: "round", turn: "turn", hotspots: "hot", mini: "mini", miniresult: "good", duelresult: "good", photo: "photo", win: "win" };
let COIN: THREE.BufferGeometry | null = null, GOLD: THREE.Material | null = null;

export interface View { stage: Stage; board: BoardView; tokens: Tokens; pic: Pictures; /** opens the winners' stage and returns what closes it */ show: (who: { chara: number; look?: Look; name: string; rank: number; photos: number; coins: number }[]) => () => void }
type Tone = "good" | "bad" | "gold" | "note" | "";
/** text is read out, say is what stands there */
interface Line { icon: Glyph; text: string; tone: Tone; say: Tok[] | HTMLElement }
/** Replays what the session reports, one event at a time, moves the camera, then waits for the next choice. Every change of scene is a page of the curtain. */
export class Director {
  private q: Result[] = []; private busy = false; private hud: Hud; private shown: Shown[]; private hops = 0; private fast = false; private skip = false; private v: View; private session: Session; private exit: () => void; private again: () => void; over = false; private cur = 0; private off: () => void; private root: HTMLElement; private walk = 1; private riding = false; private picked = ""; private now: GameState; private net: Together | undefined; private asked = 0; private clear: (() => void) | null = null;
  constructor(root: HTMLElement, v: View, session: Session, exit: () => void, again: () => void) {
    this.root = root; this.v = v; this.session = session; this.exit = exit; this.again = again; const s = session.state, { stage, tokens, board } = v; this.now = s; this.net = session.net; stage.speed = 1; curtain.speed = () => stage.speed;
    this.hud = new Hud(root, v.pic, {
      hurry: () => { this.skip = true; this.pace(); }, speed: () => { this.fast = !this.fast; this.pace(); return this.fast; }, quit: () => this.leave(), ...(session.net ? { react: (e: string) => session.net!.react(e) } : {}), map: (on) => { stage.map(on); board.links(on); },
      // where a card can lead: rings on the spaces, dots along the roads
      ends: (n) => { const st = this.state, p = st.players[st.turn]; board.unmark(); if (!n) { board.ends([]); return; } board.roadsTo(NEXT[p.pos].map((to, i) => ({ ids: leadsTo(p.pos, to).ids.slice(0, n.length ? Math.max(...n) + 1 : 3), color: n.length ? "#E5A34D" : BRANCH[i % 6] }))); board.ends([...new Set(n.flatMap((k) => reachable(st, k)))], "#E5A34D"); const m = Math.max(3, ...n); this.stand(p.id, m > 3 ? { view: 4.4 + m * 0.95, pitch: SHOT.turn.pitch } : SHOT.turn, this.next(p.pos)); },
      ride: (mode, to) => { board.ends([]); if (!to) { board.unmark(); return; } const p = this.state.players[this.state.turn].pos; board.rideTo(mode, p, to); const T = [p, ...to.map(placeId)].map((i) => SPOT[i]), c = T.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(T.length), wide = Math.max(...T.map((x) => x.angleTo(c))) * 15; stage.shot(c, { view: Math.min(17, Math.max(8, wide * 1.2)), pitch: SHOT.turn.pitch + 0.25, sink: Math.min(0.8, wide / 30) }); },
      look: (k) => { if (k === null) this.stand(this.state.turn, SHOT.turn); else stage.map(true, typeof k === "number" ? tokens.list[k].position : SPOT[placeId(k)]); },
    });
    this.shown = s.players.map((p) => ({ coins: p.coins, photos: [...p.photos], hand: [...p.hand], ticket: p.ticket, wins: p.wins, pos: p.pos })); this.mark(); this.hud.onLayout = (l, t, r, b) => stage.inset(l, t, r, b);
    tokens.setup(s.players.map((p) => p.chara), s.players.map((p) => p.pos), s.players.map(lookOf)); board.signsOn = true; board.avoid = () => this.hud.zones(); this.hud.mount(s, this.shown, session.seats); this.off = stage.every(() => { this.hud.ringArrows((id) => stage.screen(SPOT[id]), this.state.players[this.state.turn].pos); });
    session.onResult = (r) => { if (!this.net) { if (r.state.phase === "over") trip.clear(); else trip.save(r.state); } this.q.push(r); this.pace(); this.behind(); void this.drain(); }; if (this.net) { const on = this.net.on; on.react = (p, e) => this.hud.react(p, e); on.away = (L) => this.hud.away(L); on.weak = (x) => this.hud.weak(x); document.addEventListener("visibilitychange", this.behind); } void this.opening(s);
  }
  /** what the screen has reached; over the net the game may be a few moves ahead */
  get state() { return this.now; }
  /** Somebody who looked away for long does not watch everything again: the trip is shown as it is now */
  private behind = () => { if (this.net && !document.hidden && this.q.length > 7 && performance.now() - this.asked > 5000) { this.asked = performance.now(); this.net.resync(); } };
  /** Another picture of the same trip takes over */
  stop() { if (!this.over) this.shut(); }
  private leave() { this.shut(); this.net?.leave(); this.exit(); }
  private close: (() => void) | null = null;
  private shut() { this.over = true; this.clear?.(); this.clear = null; document.removeEventListener("visibilitychange", this.behind); if (this.net) this.net.on = {}; this.close?.(); this.close = null; this.root.classList.remove("showtime"); curtain.clear(); this.off(); this.hud.free(); const { stage, board } = this.v; stage.map(false); board.links(false); stage.speed = 1; board.unmark(); board.ends([]); board.hot([]); }
  /** Everybody plays at the same speed. Faster only if the player asks for it: x2 in the menu, or the button during a computer turn. */
  private pace() { this.v.stage.speed = (this.fast ? 2 : 1) * (this.skip ? 3 : 1) * (this.net && this.q.length > 1 ? 2.5 : 1); }
  private human(p: number) { return this.session.seats.includes(p); }
  /** the nearest hot spot: the camera looks that way */
  private next(pos: number) { const k = [...this.hud.hotNow].sort((a, b) => walk(pos, placeId(a)) - walk(pos, placeId(b)))[0]; return k && placeId(k) !== pos ? SPOT[placeId(k)] : undefined; }
  /** the camera stands behind a player and looks toward a point */
  private stand(p: number, s: Shot, toward?: THREE.Vector3) { const { stage, tokens } = this.v; stage.shot(tokens.pos(p), s, toward); }
  /** One page of the curtain, in the colour of a traveler. During a computer turn it carries the button to go faster. */
  private async page(s: Scene, p = this.cur) { if (this.over) return; const P = this.state.players[p]; this.v.stage.maxStep = 0.05; if (this.net && s.sec === 0) s = this.q.length > 1 ? { ...s, sec: PACE.pick } : { ...s, auto: 10 }; await curtain.play({ voice: s.id === "round" && this.state.round >= ROUNDS - 2 ? "last" : s.id === "turn" && !this.human(p) ? undefined : VOICE[s.id ?? ""], me: CHARA[P.chara].color, ...(!this.human(p) && s.sec ? { hurry: () => { this.skip = true; this.pace(); } } : {}), ...s }); }
  private async opening(s: GameState) {
    const { stage, board } = this.v; this.busy = true; const back = s.seq > 0; setMusic(!back ? "intro" : s.round >= ROUNDS - 2 ? "tense" : "board"); this.hud.setRound(s.round, s.final); this.hud.hotNow = back ? [...s.hot] : []; this.hud.theme = s.theme; this.cur = back ? s.turn : (this.session.seats[0] ?? 0); this.hud.turn(this.cur); this.hud.busy(s.players[this.cur], t("Get ready")); if (back) board.hot(s.hot);
    await this.page({ id: "mission", mood: "calm", over: "HOT SPOT HUNT", glyph: "camera", title: back ? t("Welcome back!") : t("Most photos win!"), sub: back ? t("Your trip goes on where you left it.") : t("Win coins in mini-games. Reach a hot spot and pay {n} coins for a souvenir photo.", { n: PHOTO_COST }), parts: back ? [pict(t("Round {n}", { n: s.round }), "@turn", `${s.round}/${ROUNDS}`)] : [pict(t("Win coins in mini-games. Reach a hot spot and pay {n} coins for a souvenir photo.", { n: PHOTO_COST }), "#die5", ">", "#coin", "10", ">", "#camera"), pict(t("{n} rounds. If the lead is shared, extra rounds follow.", { n: ROUNDS }), "@turn", ROUNDS, ">", "#camera", icon.arrow(0), "=", "#trophy")], sec: PACE.mission, mid: () => { this.v.tokens.setActive(this.cur, s.players[this.cur].chara); if (back) this.stand(this.cur, SHOT.turn, this.next(s.players[this.cur].pos)); else { stage.cruise({ view: 12.5, pitch: 0.85, sink: 0.55 }, 0.32); this.hud.quiet(true, pict(t("12 countries, 3 airports, 3 seaports, one start: Japan"), "@city", 12, "@plane", 3, "@ferry", 3)); } stage.cut(); } }, this.cur);
    if (!back && !this.over) { await this.pause(PACE.orbit); this.hud.quiet(false); } // once round the globe
    this.busy = false; if (!this.over) this.session.start();
  }
  /** Waits, but a tap on the picture goes on */
  private async pause(sec: number) { let on = true; const f = () => { on = false; }, t0 = performance.now(); addEventListener("pointerdown", f); while (!this.over && (performance.now() - t0) / 1000 < sec && (on || (performance.now() - t0) / 1000 < 1.2)) await new Promise((r) => setTimeout(r, 50)); removeEventListener("pointerdown", f); }
  private async drain() { if (this.busy || this.over) return; this.busy = true; this.clear?.(); this.clear = null; let last: Result | undefined; while (this.q.length && !this.over) { last = this.q.shift()!; this.now = last.state; this.pace(); for (const e of last.events) { if (this.over) break; if (e.t !== "coins") await this.pour(); await this.play(e, last.state); } if (!this.over) await this.pour(); if (!this.over && last.state.phase !== "over" && this.human(last.state.turn)) await this.flush(); } this.busy = false; if (last && !this.over) this.prompt(last.state); }
  private prompt(s: GameState) {
    if (s.phase === "over") return; if (s.phase === "mini" || s.phase === "duel") { void this.mini(s); return; } const p = s.players[s.turn], { board, stage } = this.v, send = (a: Action) => { this.clear?.(); this.clear = null; board.ends([]); board.unmark(); this.hud.busy(p, t("On the way")); this.session.send(p.id, a); }; this.hud.steps(null); if (s.phase === "pick") { this.cur = p.id; this.hud.turn(p.id); }
    if (!this.human(p.id)) { this.hud.busy(p, t(s.phase === "fork" ? "Choosing a road" : s.phase === "move" ? "Choosing a card" : "Deciding")); void stage.wait(s.phase === "fork" ? 0.6 : 1).then(() => { if (!this.over) this.session.ready(s.seq); }); return; }
    if (this.net) { this.session.ready(s.seq); const late = window.setTimeout(() => this.hud.hint(t("Choose soon, or the computer plays for you.")), 65000); this.clear = () => clearTimeout(late); }
    switch (s.phase) {
      case "pick": this.hud.pick(s, send); break;
      case "move": this.hud.move(s, send); break;
      case "photo": this.closeUp(p.id, p.pos); this.hud.photo(s, send); break;
      case "port": this.hud.port(s, send); break;
      case "shop": this.closeUp(p.id, p.pos); this.hud.shop(s, send); break;
      case "fork": this.stand(p.id, SHOT.fork, this.next(p.pos)); board.roadsTo(exits(s).map((to, i) => ({ ids: leadsTo(p.pos, to).ids, color: BRANCH[i % 6] }))); board.ends(exits(s), exits(s).map((_, i) => BRANCH[i % 6])); this.hud.fork(s, send);
    }
  }
  /** The start of a round: everyone on this device plays the same mini-game, or lets it play itself */
  private async mini(s: GameState) {
    const id = s.mini!, people = this.session.seats, scores: (number | null)[] = s.players.map(() => null), g = miniOf(id), auto = minis.auto(); this.skip = false; this.pace(); this.v.board.unmark(); this.v.board.ends([]); this.hud.steps(null); this.hud.map(false); this.root.querySelector(".modal")?.remove(); this.hud.busy(s.players[people[0] ?? 0], t("Mini-game time")); if (s.phase === "mini") minis.played(id); const duel = s.phase === "duel", solo = nameOf(s.players[s.turn]), rivals = s.players.length - 1, D = duelOf(s.players.length), others = s.players.map((p) => p.id).filter((i) => i !== s.turn);
    await this.page({ id: "mini", mood: "mini", over: duel ? "ONE AGAINST ALL" : "MINI GAME", art: h("span", {}, prop("trophy", "huge")), title: L(g.name), sub: L(g.rule), parts: duel ? [pict(rivals === 1 ? t("One on one: whoever does better wins.") : t("{n} against {r}. To win, {n} has to beat at least {k} of them.", { n: solo, r: rivals, k: D.need }), this.hud.facePic(s.turn), "VS", ...others.map((i) => this.hud.facePic(i)), rivals > 1 ? h("small", {}, `${D.need}/${rivals}`) : null), h("p", { class: "fx prizes" }, pict(t("{n} wins: +{a}", { n: solo, a: D.one }), this.hud.facePic(s.turn), "@coin", "+" + D.one), pict(rivals === 1 ? t("{n} wins: +{a}", { n: nameOf(s.players[1 - s.turn]), a: D.rest }) : t("The others win: +{a} each", { a: D.rest }), ...others.map((i) => this.hud.facePic(i)), "@coin", "+" + D.rest))] : [prizeRow(MINI_PAY.slice(0, s.players.length))], sec: PACE.mini, mid: () => sfx.intro() }, people[0]); if (this.over) return;
    if (this.net) { await this.together(id, duel ? t("One against all") : t("Round {n}: mini-game", { n: s.round }), s.seq); return; }
    if (!auto) { const r = await runMini(this.root, id, this.hud.rivals(), duel ? t("One against all") : s.final ? t("Overtime: mini-game") : t("Round {n}: mini-game", { n: s.round })); r.forEach((x, i) => (scores[i] = x)); } if (!this.over) this.session.send(this.human(s.turn) ? s.turn : people[0], { type: "mini", scores });
  }

  /** The match with everybody's own device. The result comes from the room, like every other move. */
  private async together(id: string, head: string, seq: number) {
    const net = this.net!, field = this.hud.rivals(), me = this.session.seats[0], past = () => this.over || this.q.length > 0 || this.session.state.seq > seq; this.busy = true; let wait = false;
    while (!past()) {
      const box = lobby(this.root, id, field, me, head, () => this.session.ready(seq), wait); if (wait) this.session.ready(seq); net.on.set = (L) => box.set(L); this.clear = () => box.close(); const go = await net.match(); box.close(); this.clear = null; net.on.set = undefined; if (!go || this.over) break;
      const end = () => { go.drive.close(); }; this.clear = end; await show(this.root, this.v.stage, field, go.me, go.drive); this.clear = null; wait = true;
    }
    this.busy = false; if (!this.over) void this.drain();
  }

  /* ---- one page for everything small that happened in a turn ---- */
  private rep: { p: number; best: number; title: string; tone: Tone; lines: Line[]; art: Node | null } | null = null; private had: number[] = [];
  private mark() { this.had = this.shown.map((v) => v.coins); }
  /** Adds a line. The weightiest one gives the page its title and its colour. */
  private note(p: number, best: number, title: string, line: Line, art: Node | null = null) { if (!this.rep) this.rep = { p, best: -1, title, tone: line.tone, lines: [], art: null }; const x = this.rep; if (this.human(p) && !this.human(x.p)) x.p = p; x.lines.push(line); if (best > x.best) { x.best = best; x.title = title; x.tone = line.tone; x.art = art; } }
  private row(l: Line) { return h("div", { class: "row " + l.tone }, h("i", { class: "g" }, ic(l.icon)), Array.isArray(l.say) ? pict(l.text, ...l.say) : l.say); }
  /** Coins before and after */
  private sums(p: number) { const a = this.had[p], b = this.shown[p].coins, d = b - a; return d ? h("p", { class: "bal " + (d > 0 ? "up" : "down"), "aria-label": `${nameOf(this.state.players[p])}: ${a} → ${b}` }, ic("coin"), h("span", {}, `${a} → `, h("b", {}, String(b))), h("em", {}, (d > 0 ? "+" : "−") + Math.abs(d))) : null; }
  /** What matters to a person waits for a tap; the rest goes on by itself. */
  private async flush() {
    const x = this.rep; this.rep = null; if (!x) return; const me = this.human(x.p), lines = x.lines.slice(-5); await this.page({ id: "result", mood: x.tone === "gold" ? "gold" : x.tone === "bad" ? "bad" : x.tone === "good" ? "good" : "calm", art: x.art ?? this.hud.facePic(x.p), title: x.title, parts: [...lines.map((l) => this.row(l)), this.sums(x.p)], sec: me ? 0 : resultTime(lines.length) }, me ? x.p : this.cur); this.mark();
  }
  private coming: { p: number; d: number }[] = [];
  /** All coins that moved at the same moment, huge in the middle */
  private async pour() { const L = this.coming.filter((x) => x.d); this.coming = []; if (!L.length || this.over) return; this.hud.pops(L); for (const { p, d } of L) this.toss(p, d); await this.v.stage.wait(PACE.coins); this.hud.pops([]); this.mark(); }
  private who(p: number, s: GameState) { return nameOf(s.players[p]); }
  /** A computer traveler says something, not every time */
  private feel(p: number, e: string, s: GameState) { if (p >= 0 && s.players[p].kind === "cpu" && Math.random() < 0.5) this.hud.react(p, e); }
  /** Two or more share the lead, by the real numbers */
  private race(s: GameState): HTMLElement | null { const R = standing(this.shown.map((x) => ({ ...x, coins: 0 }))), A = s.players.filter((_, i) => R[i] === 1), n = this.shown[A[0].id].photos.length; return s.round > 3 && n && A.length > 1 && A.length < s.players.length ? pict(`${t("Close race!")} ${t("{a} lead with {n} each.", { a: A.map(nameOf).join(", "), n: num(n, "photo") })}`, "#trophy", ...A.map((p) => this.hud.facePic(p.id)), "@camera", n) : null; }
  /** Arriving in a named place: its name on a full page, then the line-up in front of the landmark */
  private async town(p: number, s: GameState) {
    const at = this.shown[p].pos, c = BOARD[at].place!, hot = this.hud.hotNow.includes(c.key); if (c.kind === "country" && !hot) return; // an ordinary space: no page, nothing happens
    const sub = hot ? `${t("This is a hot spot!")} ${t(SOUVENIRS[c.key][s.theme])}` : c.kind === "airport" ? t("An airport") : c.kind === "seaport" ? t("A seaport") : t("Back at START"); if (hot) sfx.goal();
    await this.page({ id: "town", mood: hot ? "gold" : "calm", over: hot ? "HOT SPOT" : "ARRIVAL", art: this.hud.sightPic(c.key), title: placeName(c.key), sub: `${this.who(p, s)}: ${sub}`, parts: [hot ? pict(sub, "#sign", ">", h("img", { class: "goodie", src: this.v.pic.goods(`${c.key}.${s.theme}`), alt: "" }), "@coin", "−" + PHOTO_COST) : c.kind === "airport" || c.kind === "seaport" ? pict(sub, c.kind === "airport" ? "@plane" : "@ferry", "@coin", "−" + JUMP_COST) : c.kind === "start" ? pict(sub, "@start", "@card", "+1") : null], sec: PACE.town, mid: () => { this.v.tokens.settle(); this.closeUp(p, at); this.v.stage.cut(); } }); await this.v.stage.wait(PACE.lineup);
  }
  private async play(e: GameEvent, s: GameState) {
    const { stage: st, board, tokens } = this.v, hud = this.hud, v = this.shown[e.p], pl = s.players[e.p], me = this.who(e.p, s), mine = this.human(e.p), up = () => hud.refresh(e.p);
    switch (e.t) {
      case "round": { await this.flush(); this.skip = false; this.pace(); const n = e.round - ROUNDS, race = this.race(s); await this.page({ id: "round", mood: "round", over: e.final ? "OVERTIME" : `ROUND ${String(e.round).padStart(2, "0")}`, title: e.final ? t("Overtime round {n}", { n }) : t("Round {n}", { n: e.round }), sub: (e.final ? t("The first photo ends the game and counts twice.") : t("First a mini-game: it gives coins and decides who goes first.")), parts: [e.final ? pict(`${t("The first photo ends the game and counts twice.")} ${t("at most {n} rounds", { n: EXTRA })}`, "#camera", "×2", ">", "#trophy") : h("div", { class: "pips", role: "img", "aria-label": t("Round {n} of {all}", { n: e.round, all: ROUNDS }) }, ...Array.from({ length: ROUNDS }, (_, i) => h("i", { class: i + 1 < e.round ? "done" : i + 1 === e.round ? "on" : "" }))), race ?? (e.final ? null : pict(t("First a mini-game: it gives coins and decides who goes first."), "#die5", ">", "#coin", "@ranks"))], sec: PACE.round, mid: () => { setMusic(e.round >= ROUNDS - 2 ? "tense" : "board"); hud.setRound(e.round, e.final); hud.played(null); this.cur = e.p; hud.turn(e.p); hud.busy(pl, t("Get ready")); board.unmark(); tokens.setActive(e.p, pl.chara); tokens.settle(); this.stand(e.p, SHOT.turn); st.cut(); } }, e.p); break; }
      case "hotspots": {
        if (e.why === "taken") { hud.hotNow = [...e.places]; board.hot(e.places); hud.hots(); break; } if (e.why !== "moved") await this.flush(); sting("hotspot"); const f = hud.focus(), from = this.shown[f].pos, last = e.why === "final";
        await this.page({ id: "hotspots", mood: "gold", over: last ? "OVERTIME" : "WORLD TOUR", title: last ? t("Extra rounds!") : e.why === "moved" ? t("A hot spot moves!") : t("New hot spots"), parts: [h("div", { class: "postcard" + (e.places.length < 2 ? " single" : e.places.length < 3 ? " pair" : "") }, h("header", {}, h("i", { class: "host" }), ic(THEMES[e.theme].icon), h("b", {}, t(THEMES[e.theme].name)), h("i", { class: "stamp" }, ic("camera"), "−" + PHOTO_COST)), h("div", { class: "trio" }, ...e.places.map((k) => h("figure", {}, h("img", { src: this.v.pic.goods(`${k}.${e.theme}`), alt: "" }), h("figcaption", {}, h("span", {}, flagImg(k), h("b", {}, placeName(k))), h("em", { "aria-label": t("{n} away", { n: num(walk(from, placeId(k)), "step") }) }, ic("walk"), String(walk(from, placeId(k))))))))), last ? pict(t("The first photo ends the game and counts twice."), "#camera", "×2", ">", "#trophy") : null], sec: PACE.reveal + (e.places.length > 1 ? 1.5 : 0), more: e.why === "start", mid: () => { hud.hotNow = [...e.places]; hud.theme = e.theme; board.hot(e.places); hud.where(this.shown[this.cur].pos); } }); break; }
      case "pick": { this.picked = L(miniOf(e.id).name); await this.page({ id: "pick", mood: "mini", over: "LAST PLACE PICKS", art: hud.facePic(e.p), title: this.picked, sub: t("{n} picks the mini-game", { n: me }), sec: PACE.pick, more: true }, e.p); break; }
      case "minigame": {
        const g = miniOf(e.id), order = s.players.map((p) => p.id).sort((a, b) => e.ranks[a] - e.ranks[b] || e.order.indexOf(a) - e.order.indexOf(b)), was = this.shown.map((x) => x.coins); sting("result"); this.shown.forEach((x, i) => { x.coins += e.pay[i]; if (e.ranks[i] === 1) x.wins++; });
        await this.page({ id: "miniresult", mood: "gold", over: "RESULT", art: this.steps(s, e.ranks), title: t("Turn order"), sub: undefined, parts: order.map((i) => h("div", { class: "line pod", role: "img", "aria-label": `${nth(e.ranks[i])} ${nameOf(s.players[i])}: ${scoreText(g, e.scores[i])}${e.auto[i] && s.players[i].kind === "human" ? ` (${t("auto")})` : ""}, +${e.pay[i]} (${was[i]} → ${this.shown[i].coins})`, style: `--c:${CHARA[s.players[i].chara].color}`, "data-seat": i }, medal(e.ranks[i]), hud.facePic(i), h("span", {}, scoreText(g, e.scores[i])), h("strong", {}, ic("coin"), "+" + e.pay[i]))), sec: 0, next: t("Next"), mid: () => { applause(); hud.order(e.order); s.players.forEach((_, i) => hud.refresh(i)); } }, this.session.seats[0]); this.mark(); this.feel(e.ranks.indexOf(1), "fire", s); break; }
      case "turn": {
        await this.flush(); this.skip = false; this.pace(); this.cur = e.p; this.riding = false; const k = [...hud.hotNow].sort((a, b) => walk(v.pos, placeId(a)) - walk(v.pos, placeId(b)))[0], n = k ? walk(v.pos, placeId(k)) : 0;
        await this.page({ id: "turn", mood: "turn", over: mine ? "YOUR TURN" : "NEXT", art: hud.facePic(e.p), title: turnOf(pl), sub: mine ? (this.session.seats.length > 1 ? t("Hand the device to {n}.", { n: me }) + " " : "") + (n ? t("{place} is {n} away. Choose 1 card.", { place: placeName(k), n: num(n, "step") }) : t("You are at a hot spot!")) : undefined, parts: mine ? [this.session.seats.length > 1 ? pict(t("Hand the device to {n}.", { n: me }), "@phone", ">", hud.facePic(e.p)) : null, k ? (n ? pict(t("{place} is {n} away. Choose 1 card.", { place: placeName(k), n: num(n, "step") }), flagImg(k), "@walk", n) : pict(t("You are at a hot spot!"), "#sign", icon.check())) : null] : [], sec: mine ? PACE.turn : PACE.cpu, mid: () => { this.mark(); this.hops = 0; hud.played(null); hud.steps(null); board.unmark(); board.ends([]); tokens.settle(); hud.turn(e.p); hud.busy(pl, t("Next up")); tokens.setActive(e.p, pl.chara); this.stand(e.p, SHOT.turn, this.next(v.pos)); void tokens.face(e.p, this.next(v.pos) ?? SPOT[NEXT[v.pos][0]]); st.cut(); } }); break; }
      case "draw": v.hand.push(...e.cards); if (mine) sfx.deal(); break;
      case "job": { const j = jobOf(e.id); await this.page({ id: "job", mood: "event", over: "ODD JOB", glyph: "coin", title: t(j.title), sub: t(j.text), parts: [pict(num(j.pay, "coin"), "#coin", "+" + j.pay)], sec: PACE.event }); void tokens.cheer(e.p, 1.2); break; }
      case "duelstart": { await this.page({ id: "duelstart", mood: "event", over: "ONE AGAINST ALL", art: hud.facePic(e.p), title: t("One against all"), sub: s.players.length === 2 ? t("{n} challenges {m}.", { n: me, m: nameOf(s.players[1 - e.p]) }) : t("{n} plays against everybody else.", { n: me }), parts: [pict(me, hud.facePic(e.p), "VS", ...s.players.filter((p) => p.id !== e.p).map((p) => hud.facePic(p.id)))], sec: PACE.event, more: true }); break; }
      case "duel": {
        const g = miniOf(e.id), was = this.shown.map((x) => x.coins), order = [e.p, ...s.players.map((p) => p.id).filter((i) => i !== e.p)]; this.shown.forEach((x, i) => (x.coins += e.pay[i])); (e.won ? sfx.goal : sfx.plus)();
        await this.page({ id: "duelresult", mood: "gold", over: "ONE AGAINST ALL", art: this.steps(s, s.players.map((p) => ((p.id === e.p) === e.won ? 1 : 2))), title: e.won ? t("{n} wins!", { n: me }) : s.players.length === 2 ? t("{n} wins!", { n: nameOf(s.players[1 - e.p]) }) : t("The others win!"), sub: s.players.length === 2 ? undefined : t("{n} beat {k} of {r}. {need} needed.", { n: me, k: e.beaten, r: s.players.length - 1, need: e.need }), parts: order.map((i) => h("div", { class: "line pod", role: "img", "aria-label": `${nameOf(s.players[i])}: ${scoreText(g, e.scores[i])}, +${e.pay[i]} (${was[i]} → ${this.shown[i].coins})`, style: `--c:${CHARA[s.players[i].chara].color}`, "data-seat": i }, hud.facePic(i), h("span", {}, scoreText(g, e.scores[i])), h("strong", {}, ic("coin"), "+" + e.pay[i]))), sec: 0, next: t("Next"), mid: () => { applause(); s.players.forEach((_, i) => hud.refresh(i)); tokens.settle(); } }, this.session.seats[0]); this.mark(); break; }
      case "card": {
        v.hand.splice(e.i, 1); const c = e.card, V = isVehicle(c) ? VEHICLE[c] : null; (V ? sfx.card : sfx.flip)(); board.ends([]); board.unmark(); hud.busy(pl, e.to ? t("Off to {n}", { n: placeName(e.to) }) : t("Moves {n}", { n: num(e.n, "step") })); hud.played(c); if (isGold(c)) { chime("gold"); this.flash(); this.burst(SPOT[v.pos], 50); } await st.wait(isGold(c) ? PACE.card * 1.9 : PACE.card); hud.played(null);
        if (V?.lot) await this.page({ id: "wind", mood: "event", over: "HOW FAR?", art: cardPic(c, "big"), title: num(e.n, "step"), sub: `${me}: ${t(V.name)}`, sec: PACE.wind }); this.walk = e.n; this.hops = 0; if (V && !e.to) { this.riding = true; await tokens.mount(e.p, V.mode); } if (!e.to) hud.steps(e.n); this.stand(e.p, SHOT.walk); break; }
      case "fork": { this.stand(e.p, SHOT.fork, this.next(v.pos)); hud.steps(e.left); await st.wait(0.5); break; }
      case "step": { v.pos = e.to; board.unmark(); board.ends([]); const far = (() => { let p = e.from, q = e.to; for (let i = 0; i < 2 && !BOARD[q].place; i++) { const n = NEXT[q].find((x) => x !== p)!; p = q; q = n; } return SPOT[q]; })(); this.stand(e.p, SHOT.walk, far); this.hops++; await tokens.hop(e.p, e.from, e.to, this.hops - 1, (k) => board.bump(e.to, k), stepTime(this.walk)); board.bump(e.to, 0); hud.steps(e.left); hud.where(e.to); break; }
      case "land": { hud.steps(null); board.unmark(); if (this.riding) { this.riding = false; await tokens.mount(e.p, null); } tokens.settle(); hud.where(v.pos); if (BOARD[e.at].place) await this.town(e.p, s); else if (e.kind === "shop") await this.page({ id: "shop", mood: "calm", over: "SHOP", glyph: "market", title: t("Shop"), sub: t("Vehicle cards for sale"), parts: [pict(t("Vehicle cards for sale"), "#coin", ">", "@card")], sec: PACE.shop }); break; }
      case "coins": { v.coins += e.delta; up(); if (e.src === "photo") break; (e.delta > 0 ? sfx.plus : sfx.minus)(); this.coming.push({ p: e.p, d: e.delta }); if (e.src === "surprise" && e.delta < 0) void tokens.slump(e.p); break; }
      case "photo": {
        await this.flush(); v.photos.push(e.photo); if (e.free && !e.bonus) v.ticket = false; if (!e.bonus) { this.closeUp(e.p, v.pos); await st.wait(0.7); await tokens.strike(e.p, photoOf(e.photo).theme); this.flash(); sfx.photo(); applause(); this.burst(SPOT[v.pos], 40); await st.wait(0.9); tokens.free(); }
        await this.page({ id: "photo", mood: "gold", over: e.bonus ? "BONUS PHOTO" : "SOUVENIR PHOTO", art: hud.photoPic(e.p, e.photo), title: e.bonus ? t("Bonus photo!") : t("Photo!"), sub: e.bonus ? t("A photo in overtime counts twice.") : `${t("{n} got the photo!", { n: me })} ${placeName(e.place)} · ${souvenirName(e.photo)}`, parts: [pict(t("Photos: {n}", { n: v.photos.length }), "#camera", `×${v.photos.length}`, e.free && !e.bonus ? chip("coin", "0", "go") : null), this.sums(e.p)], sec: mine ? 0 : PACE.reveal, mid: up }); this.mark(); this.feel(s.players.find((x) => x.kind === "cpu" && x.id !== e.p)?.id ?? -1, "clap", s); break; }
      case "poor": this.note(e.p, 4, t("Not enough coins"), { icon: "camera", text: t("A photo costs {n} coins. {a} has {b}.", { n: PHOTO_COST, a: me, b: v.coins }), say: ["@coin", `${v.coins}/${PHOTO_COST}`], tone: "bad" }); break;
      case "gain": { v.hand.push(e.card);
        if (isGold(e.card)) { await this.flush(); await this.page({ id: "golden", mood: "gold", art: h("div", { class: "golden" }, cardPic(e.card, "big"), rare(e.card)), title: t("Golden ticket!"), sub: `${t("{n} has a golden ticket!", { n: me })} ${t(VEHICLE[e.card].note)}`, parts: [does(e.card)], sec: mine ? 0 : PACE.reveal, mid: () => { applause(); this.burst(SPOT[v.pos], 60); } }); void tokens.cheer(e.p, 1.4); break; }
        sfx.card(); this.note(e.p, 3, t("Vehicle card!"), { icon: "card", text: `${cardName(e.card)}. ${t(VEHICLE[e.card].note)}`, say: does(e.card), tone: "good" }, cardPic(e.card, "big")); break; }
      case "hand": { v.hand = [...e.hand]; this.note(e.p, 3, e.why === "three" ? t("New shoes") : t("A blister"), { icon: "card", text: t("All face-down cards of {n} are now {k}s.", { n: me, k: e.why === "three" ? 3 : 1 }), say: ["@card", ">", e.why === "three" ? 3 : 1], tone: e.why === "one" ? "bad" : "good" }, cardPic(e.why === "three" ? 3 : 1, "big")); break; }
      case "ticket": v.ticket = true; this.note(e.p, 3, t("Free photo"), { icon: "camera", text: t("The next souvenir photo costs nothing."), say: ["@coin", 0], tone: "good" }); break;
      case "surprise": { const x = surpriseOf(e.id); await this.page({ id: "surprise", voice: x.good ? "good" : "bad", mood: x.good ? "event" : "bad", over: "SURPRISE", glyph: "chance", title: t(x.title), sub: t(x.text, { n: giftOf(s.players.length) }), parts: [effect(x.id, t(x.text, { n: giftOf(s.players.length) }), giftOf(s.players.length))], sec: PACE.event }); void (x.good ? tokens.cheer(e.p, 0.9) : tokens.slump(e.p)); break; }
      case "swap": { this.closeUp(e.p, v.pos); sfx.jet(); await tokens.swap(e.p, e.to, e.a, e.b); v.pos = e.b; this.shown[e.to].pos = e.a; hud.where(v.pos); this.note(this.human(e.to) && !mine ? e.to : e.p, 3, t("Trade places"), { icon: "swap", text: t("{a} and {b} trade places", { a: me, b: this.who(e.to, s) }), say: [hud.facePic(e.p), "@swap", hud.facePic(e.to)], tone: "" }); await st.wait(0.6); break; }
      case "ride": { await this.flush(); board.unmark(); board.ends([]); hud.steps(null); const paid = this.had[e.p] > v.coins; hud.busy(pl, paid ? t("To {place} for {n} coins", { place: placeName(BOARD[e.to].place!.key), n: JUMP_COST }) : t("On the way to {place}", { place: placeName(BOARD[e.to].place!.key) })); await tokens.ride(e.p, e.mode, e.from, e.to); v.pos = e.to; this.mark(); hud.where(e.to); await this.town(e.p, s); break; }
      case "win": await this.ending(e, s);
    }
  }
  /** The line-up: the traveler turns round, the landmark stands behind */
  private closeUp(p: number, id: number) { const { stage, tokens } = this.v, at = tokens.list[p].position; if (BOARD[id].place) { const back = sightAt(id), to = back.clone().multiplyScalar(at.length()); void tokens.toCamera(p, to.clone().sub(at), 0.2); stage.shot(at.clone().lerp(to, 0.42).setLength(at.length() + 0.75), SHOT.event, to); } else { void tokens.toCamera(p, stage.f, 0.25); this.stand(p, { view: 3, pitch: 0.6 }); } }
  /** The winners on their steps, as a picture of the real figures */
  private steps(s: GameState, ranks: number[]) { return h("img", { class: "podium", src: this.v.pic.podium(s.players.map((p) => ({ chara: p.chara, look: lookOf(p) })), ranks), alt: "" }); }
  private flash() { const f = h("div", { class: "flash" }); this.root.append(f); setTimeout(() => f.remove(), 400); }
  /** Coins jump up around the traveler and spin: real ones in the world. Lost coins fall away to the sides. */
  private toss(p: number, d: number) {
    const { stage, tokens } = this.v, n = Math.min(12, Math.abs(d)), o = new THREE.Object3D(), m = new THREE.InstancedMesh((COIN ??= coinShape()), (GOLD ??= new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.3, envMapIntensity: 2 })), n), at = tokens.list[p].position.clone(), up = at.clone().normalize(), f = stage.f.clone(), x = new THREE.Vector3().crossVectors(up, f); m.frustumCulled = false; stage.scene.add(m);
    void stage.tween(PACE.coins, (t) => { for (let i = 0; i < n; i++) { const k = Math.max(0, Math.min(1, t * 1.7 - (i / n) * 0.7)), a = (i / n) * Math.PI * 2, w = d > 0 ? 0.95 - k * 0.55 : 0.3 + k * 1.3, h = d > 0 ? 0.4 + k * 2.1 : 1.6 * (1 - k * k) + 0.1; o.position.copy(at).addScaledVector(x, Math.cos(a + k * 3) * w).addScaledVector(f, Math.sin(a + k * 3) * w).addScaledVector(up, h); upright(up, f, o.quaternion); o.rotateY(k * 11 + i); o.scale.setScalar(0.46 * Math.min(1, k * 5) * Math.min(1, (1 - k) * 6 + (t > 0.97 ? 0 : 0.001))); o.updateMatrix(); m.setMatrixAt(i, o.matrix); } m.instanceMatrix.needsUpdate = true; }).then(() => { stage.scene.remove(m); m.dispose(); });
  }
  /** confetti */
  private burst(at: THREE.Vector3, n: number) {
    const { stage } = this.v, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.08), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n), o = new THREE.Object3D(), n0 = at.clone().normalize(), P = Array.from({ length: n }, () => ({ v: new THREE.Vector3().randomDirection().multiplyScalar(1.5), r: Math.random() * 9 })), col = [...CHARA.map((c) => c.color), "#ffffff"]; P.forEach((_, i) => m.setColorAt(i, new THREE.Color(col[i % 5]))); m.frustumCulled = false; stage.scene.add(m);
    void stage.tween(1.8, (t) => { const x = t * 1.8; P.forEach((p, i) => { o.position.copy(at).addScaledVector(p.v, x * 0.85).addScaledVector(n0, 0.5 + 2.6 * x - 1.9 * x * x); o.rotation.set(p.r + x * 6, x * 5, p.r); o.scale.setScalar(Math.min(1, (1 - t) * 4)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }).then(() => { stage.scene.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); });
  }
  private async ending(e: Extract<GameEvent, { t: "win" }>, s: GameState) {
    const { stage, tokens, board } = this.v, w = s.players[e.ranking[0]], tie = e.ranks.filter((r) => r === 1).length > 1; await this.flush(); this.hud.map(false); board.unmark(); stage.speed = 1; sfx.win(); setMusic("results");
    await this.page({ id: "win", mood: "gold", over: "THE END", art: this.hud.facePic(w.id), title: tie ? t("A shared first place!") : isYou(w) ? t("You win!") : t("{n} wins!", { n: nameOf(w) }), sub: e.early ? t("The deciding photo came in overtime.") : e.over ? t("Nobody took a photo in {n} extra rounds.", { n: EXTRA }) : t("After {n} rounds", { n: ROUNDS }), parts: [h("p", { class: "tally" }, ic("camera"), h("b", {}, String(w.photos.length)), ic("coin"), h("b", {}, String(w.coins)))], sec: PACE.goal, mid: () => { applause(true); tokens.setActive(-1); this.root.classList.add("showtime"); this.close = this.v.show(s.players.map((p) => ({ chara: p.chara, look: lookOf(p), name: nameOf(p), rank: e.ranks[p.id], photos: p.photos.length, coins: p.coins }))); } }, w.id); if (this.over) return; applause(true); await stage.wait(2.4); if (this.over) return;
    endScreen(this.root, s, e, { face: (p) => this.hud.face(p), me: this.session.seats[0] ?? 0, room: !!this.net, snap: (p, k) => this.v.pic.snap(s.players[p].chara, k, lookOf(s.players[p])), again: () => { this.shut(); this.net?.home(); this.again(); }, title: () => this.leave() });
  }
}
