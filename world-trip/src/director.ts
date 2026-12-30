import * as THREE from "three";
import { sfx, signal } from "./audio.ts";
import { BOARD, goal, leadsTo, NEXT, placeId, START, steps } from "./core/board.ts";
import { eventNow, exits, FIRST_HAND, TRICK } from "./core/game.ts";
import { MINI_PAY } from "./core/game.ts";
import { miniOf } from "./core/mini.ts";
import { PLACES } from "./core/world.ts";
import type { Action, GameEvent, GameState, Player, Result } from "./core/types.ts";
import type { Session } from "./session/session.ts";
import { ITEMS, localOf, region, REGION_OF, REGIONS } from "./core/regions.ts";
import { localIn, offer, questOf } from "./core/rpg.ts";
import { ITEM_ICON, levelText, localLook, reward, whereIs } from "./ui/rpg.ts";
import { PACE, resultTime, stepTime } from "./pace.ts";
import { ABILITIES, ALL_LIT, can, find, hear, listen, lit, PLACED, regionOf, TINT, type Ability, type Trail } from "./core/signal.ts";
import { FACTS } from "./core/daily.ts";
import { curtain, type Scene } from "./ui/curtain.ts";
import { ABILITY } from "./ui/signal.ts";
import { h, ic } from "./ui/dom.ts";
import { chip, effects, RARITY } from "./ui/guide.ts";
import { Hud, type Line, type Pictures, type Shown } from "./ui/hud.ts";
import { endScreen } from "./ui/end.ts";
import { miniResult, runMini, type Row } from "./ui/minigame.ts";
import { isYou, lookOf, nameOf, placeName, turnOf } from "./ui/names.ts";
import { L } from "./mini/engines.ts";
import { lang, nth, num, pct, t } from "./i18n.ts";
import { discover, minis, passport, saveHero, saveTrail, trail, visit } from "./store.ts";
import { BoardView } from "./view/board.ts";
import type { Dice } from "./view/dice.ts";
import { BRANCH, KIND, type Glyph } from "./view/look.ts";
import { SPOT } from "./view/paths.ts";
import { SHOT, type Shot, type Stage } from "./view/stage.ts";
import { behind, scene, type Tokens } from "./view/tokens.ts";
import { reachable } from "./core/reach.ts";
import { CHARA } from "./view/travelers.ts";

/** A screen of its own for one big thing */
interface Reveal { best: number; mood?: Scene["mood"]; over: string; title: string; sub?: string; glyph?: Glyph; art?: Node; chips?: HTMLElement[] }
export interface View { stage: Stage; board: BoardView; tokens: Tokens; dice: Dice; pic: Pictures }
/** Replays what the session reports, one event at a time, moves the camera, then waits for the next choice */
export class Director {
  private q: Result[] = []; private busy = false; private hud: Hud; private shown: Shown[]; private hops = 0; private fast = false; private v: View; private session: Session; private exit: () => void; private again: () => void; private prize: Extract<GameEvent, { t: "minigame" }> | null = null; private close = ""; private news = 0; over = false; private gains = false; private cur = 0; private roundNo = 0; private greet = false; private skip = false; private off: () => void; private ways: { ids: number[]; color: string }[] = []; private root: HTMLElement;
  constructor(root: HTMLElement, v: View, session: Session, exit: () => void, again: () => void) {
    this.root = root; this.v = v; this.session = session; this.exit = exit; this.again = again; const s = session.state, { stage, tokens, board } = v; stage.speed = 1; curtain.speed = () => stage.speed;
    this.hud = new Hud(root, v.pic, {
      hurry: () => this.hurry(), later: () => this.prompt(this.state),
      ends: (n) => board.ends(n ? reachable(this.state, n) : [], "#ffffff"), speed: () => { this.fast = !this.fast; this.pace(); return this.fast; }, quit: () => this.leave(),
      ride: (r) => { const p = this.state.players[this.state.turn].pos; if (!r) { board.unmark(); return; } board.rideTo(r.mode, p, r.to); const T = r.to.map((k) => SPOT[placeId(k)]), c = T.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(T.length), far = Math.max(...T.map((t) => t.distanceTo(c))); stage.shot(c, { ...SHOT.look, view: Math.max(SHOT.look.view, far * 1.25) }); },
      look: (k) => { if (k === null) this.stand(this.state.turn, SHOT.turn); else stage.map(true, typeof k === "number" ? tokens.list[k].position : SPOT[placeId(k)]); }, map: (on) => stage.map(on),
    });
    this.shown = s.players.map((p) => ({ coins: p.ledger.start, stamps: [], photos: [], hand: p.hand.slice(0, FIRST_HAND[p.id]), pass: false, tired: false, pos: START, frozen: [], cold: false, bomb: false, shield: false, revenge: null, hero: structuredClone(p.hero) })); this.mark(); this.hud.onLayout = (l, t, r, b) => stage.inset(l, t, r, b);
    tokens.setup(s.players.map((p) => p.chara), s.players.map((p) => p.pos), s.players.map(lookOf)); board.signsOn = true; this.hud.mount(s, this.shown, session.seats); this.off = stage.every(() => { const a = tokens.list[s.turn < 0 ? 0 : this.state.turn]; if (a) { const [x, y] = stage.screen(a.position); this.hud.ringArrows(x, y); } });
    session.onResult = (r) => { this.keep(r.state); this.q.push(r); void this.drain(); }; for (const i of session.seats) if (s.players[i].kind === "human") this.trails.set(i, trail(i)); this.busy = true; this.hud.turn(0, 1); this.hud.busy(s.players[0], t("Get ready")); stage.shot(SPOT[START], { view: 4, pitch: 0.3, yaw: behind(SPOT[NEXT[START][0]].clone().sub(SPOT[START])) });
  }
  /** The curtain is closed: the first events may come */
  begin() { this.busy = false; if (!this.over) this.session.start(); }
  private hurry() { this.skip = true; this.pace(); }
  /** One change of scene over the whole window. During a computer turn it carries the button that makes the turn faster. */
  private scene(x: Omit<Scene, "sec"> & { sec: number }, p?: number) { return this.over ? Promise.resolve() : curtain.play({ ...(p !== undefined && !this.human(p) && !this.skip ? { hurry: () => this.hurry() } : {}), ...(p !== undefined ? { me: CHARA[this.state.players[p].chara].color } : {}), ...x }); }
  /** Progress of the people is saved after every action, so nothing is lost when a trip ends early */
  private keep(s: GameState) { for (const p of s.players) if (p.kind === "human") saveHero(p.id, p.hero); }
  private sky: HTMLElement | null = null;
  private weather(k?: "rain" | "snow" | "dust") { this.sky?.remove(); this.sky = k ? h("div", { class: "sky " + k, "aria-hidden": "true" }) : null; if (this.sky) this.root.prepend(this.sky); }
  get state() { return this.session.state; }
  private leave() { this.shut(); this.exit(); }
  private shut() { this.over = true; curtain.clear(); this.v.board.signals([]); this.v.board.guest = null; this.weather(); this.off(); this.hud.free(); const { stage, board } = this.v; stage.map(false); stage.speed = 1; board.unmark(); board.ends([]); board.hot([]); board.needs([]); }
  /** Everybody plays at the same speed. Faster only if the player asks for it: x2 in the menu, or the button during a computer turn. */
  private pace() { this.v.stage.speed = (this.fast ? 2 : 1) * (this.skip ? 3 : 1); }
  private human(p: number) { return this.session.seats.includes(p); }
  /** the camera takes the place of a player */
  private stand(p: number, s: Shot, toward?: THREE.Vector3) { const { stage, tokens } = this.v, at = tokens.list[p].position; stage.shot(tokens.pos(p), { ...s, yaw: toward ? behind(toward.clone().sub(at)) : undefined }); }
  /** a point three spaces on, along the road to the goal */
  private onward(from: number, to: number) { let p = from; for (let i = 0; i < 3 && p !== to; i++) p = NEXT[p].reduce((a, b) => (steps(b, to) < steps(a, to) ? b : a)); return SPOT[p === from ? NEXT[from][0] : p]; }
  /** two spaces on in the same direction, or as far as the road is certain */
  private further(a: number, b: number) { const on = BOARD[b].place ? undefined : NEXT[b].find((x) => x !== a); return SPOT[on ?? b]; }
  private async drain() { if (this.busy) return; this.busy = true; let last: Result | undefined; while (this.q.length && !this.over) { last = this.q.shift()!; for (const e of last.events) { if (this.over) break; await this.play(e, last.state); } if (!this.over && last.state.phase !== "over" && (this.human(this.cur) || last.state.phase === "mini")) await this.flush(last.state); } this.busy = false; if (last && !this.over) this.prompt(last.state); }
  private prompt(s: GameState) {
    if (s.phase === "over") return; if (s.phase === "mini") { void this.mini(s); return; } const p = s.players[s.turn], send = (a: Action) => { this.v.board.ends([]); this.v.board.unmark(); this.hud.busy(p, t("On the way")); this.session.send(p.id, a); }, { board, stage } = this.v; this.hud.steps(null);
    if (!this.human(p.id)) { this.hud.busy(p, t(s.phase === "fork" ? "Choosing a road" : s.phase === "event" ? "Deciding" : "Thinking")); void stage.wait(s.phase === "fork" ? 0.45 : 0.7).then(() => { if (!this.over) this.session.ready(); }); return; }
    if (s.phase === "move") { board.unmark(); this.hud.move(s, send); if (this.greet) { this.greet = false; const first = this.trails.get(p.id)?.found.length === 0; void this.scene({ id: "turn", mood: "turn", over: "YOUR TURN", title: turnOf(p), sub: first ? t("Walk toward the signal.") : t("Roll the die, or pick cards."), art: this.portrait(p.id), sec: PACE.turn }, p.id); } }
    else if (s.phase === "event") void this.asks(s, send);
    else { this.ways = exits(s).map((to, i) => ({ ids: leadsTo(p.pos, to).ids, color: BRANCH[i % 6] })); board.roadsTo(this.ways); this.hud.fork(s, (to) => { const a = SPOT[p.pos], b = SPOT[to]; return ((Math.atan2(b.x - a.x, -(b.z - a.z)) + this.v.stage.yaw) * 180) / Math.PI; }, send); }
  }
  /** First the screen that says what this is, then the choices, which are already there when the curtain opens */
  private async asks(s: GameState, send: (a: Action) => void) {
    const p = s.players[s.turn]; if (this.hud.talking(s)) { const l = localIn(REGION_OF[p.pos]); if (this.new("talk", s, "")) await this.scene({ id: "talk", mood: "calm", over: "HELLO", title: t(l.name), sub: t(l.job), art: h("img", { class: "npcpic", src: this.v.pic.portrait(localLook(l)), alt: "" }), sec: PACE.talk, mid: () => this.hud.event(s, send) }, p.id); else this.hud.event(s, send); return; }
    if (!(await this.intro(s, () => this.hud.event(s, send)))) this.hud.event(s, send);
  }
  /** true = this was not told yet at this stop */
  private told = ""; private new(k: string, s: GameState, id: string) { const x = `${k}/${s.round}/${s.turn}/${s.players[s.turn].pos}/${id}`; if (this.told.includes(x + ";")) return false; this.told = this.told.slice(-400) + x + ";"; return true; }
  private async intro(s: GameState, mid?: () => void) {
    if (!s.event || !this.new("event", s, s.event)) return false; const x = eventNow(s), pos = s.players[s.turn].pos, c = BOARD[pos].place, id = s.event.split(":")[0], k = id === "place" ? null : KIND[id as keyof typeof KIND];
    await this.scene({ id: "event", mood: "event", over: "EVENT", title: t(x.title), sub: c ? placeName(c.key) : t(KIND[BOARD[pos].kind].label), glyph: k ? (id as Glyph) : "stop", sec: PACE.event, mid }, s.turn); return true;
  }
  private portrait(p: number) { return h("img", { class: "face", src: this.hud.face(p), alt: "" }); }

  /* ---- signals: only for people, only light and stories. See core/signal.ts ---- */
  private trails = new Map<number, Trail>();
  /** Lights and tones for the person who plays. During a computer turn it stays quiet. */
  private radar(p: number, ping = false) {
    const { board } = this.v; let T = this.trails.get(p); if (!T) { board.signals([]); this.hud.near(0, []); return; } const pos = this.shown[p].pos; T = listen(T, pos); this.trails.set(p, T); saveTrail(p, T);
    const x = hear(T, pos), all = can(T, "resonance"), near = x ? (Math.max(x.near, T.found.length < 2 ? 1 : 0) as typeof x.near) : 0, on = T.on.filter((k) => all || T!.found.length < 2 || (k === x?.k && near) || hear({ ...T!, on: [k] }, pos)!.near); board.signals(on.map((k) => ({ id: placeId(k), near: k === x?.k ? near : 1, tint: TINT[regionOf(k)] }))); this.hud.near(near, on); if (ping && x?.near) signal(x.near);
  }
  /** The traveler stands still at a signal: ring, dark, pillar of light, tone, story */
  private async sense(p: number) {
    const T = this.trails.get(p), pos = this.shown[p].pos, c = BOARD[pos].place; if (!T || !c || this.over || !T.on.includes(c.key)) return; const { board } = this.v, dark = !lit(T.found).includes(regionOf(c.key)), next = find(T, c.key), last = c.key === "start"; this.trails.set(p, next); saveTrail(p, next); signal(4, 0.2); this.v.stage.cinema = 1; await board.found(pos, TINT[regionOf(c.key)]); this.v.stage.cinema = 0;
    const n = lit(next.found).length, r = regionOf(c.key); await this.scene({ id: "signal", mood: "signal", over: last ? "THE GREAT SIGNAL" : "SIGNAL FOUND", title: last ? t("The great signal") : t("You found a signal!"), sub: last ? t("START") : `${placeName(c.key)} · ${t(region(r).name)}`, glyph: "signal", me: TINT[r], sec: 0, parts: [h("p", { class: "lore" }, last ? t("All regions answer at once. The light you followed was the way home.") : t(FACTS[c.key])), last ? null : h("p", { class: "tally" }, h("b", {}, `${next.found.filter((k) => k !== "start").length} / ${PLACED.length}`), h("span", {}, dark ? t("{r} is lit: {n} of {all} regions", { r: t(region(r).name), n, all: ALL_LIT }) : t("signals found")))] }, p); await this.teach(p); this.radar(p);
  }
  /** New things the detector can do */
  private async teach(p: number, by = "") {
    const T = this.trails.get(p); if (!T) return; for (const a of ABILITIES) if (!T.told.includes(a) && can(T, a, this.shown[p].hero)) { T.told.push(a); saveTrail(p, T); await this.scene({ id: "ability", mood: "signal", over: "NEW ABILITY", title: t(ABILITY[a as Ability].name), sub: by && a === "echo" ? t("{n} teaches you to listen back.", { n: by }) : undefined, glyph: "signal", parts: [h("p", { class: "lore" }, t(ABILITY[a as Ability].note))], sec: PACE.reveal }, p); }
  }
  /** The end of a walk or a ride */
  private here = "";
  private async arrive(p: number, s: GameState) {
    const pos = this.shown[p].pos, c = BOARD[pos].place, key = `${s.round}/${p}/${pos}`; if (this.here !== key) { this.here = key; const r = REGION_OF[pos]; await this.scene(c ? { id: "town", mood: "calm", over: "ARRIVED", title: placeName(c.key), sub: `${t(region(r).name)} · ${t(region(r).climate)}`, art: h("img", { class: "sight", src: this.v.pic.sight(c.key), alt: "" }), me: TINT[r], sec: PACE.town } : { id: "land", mood: "calm", over: "ARRIVED", title: t(KIND[BOARD[pos].kind].label), sub: whereIs(pos), glyph: BOARD[pos].kind as Glyph, sec: PACE.land }, p); }
    await this.sense(p);
  }
  /** Between two rounds: everyone on this device plays the same mini-game, or lets it play itself */
  private async mini(s: GameState) {
    const id = s.mini!, people = this.session.seats, scores: (number | null)[] = s.players.map(() => null), g = miniOf(id), auto = minis.auto(); this.skip = false; this.pace(); this.v.dice.hide(); this.v.board.unmark(); this.v.board.ends([]); this.hud.steps(null); this.hud.map(false); this.root.querySelector(".modal")?.remove(); this.hud.busy(s.players[this.session.seats[0] ?? 0], t("Mini-game time")); minis.played(id);
    await this.scene({ id: "mini", mood: "mini", over: "MINI GAME", title: L(g.name), sub: L(g.rule), glyph: "game", parts: [h("p", { class: "fx" }, ...MINI_PAY.map((n, i) => chip("coin", `${nth(i + 1)} +${n}`, "gold")))], sec: PACE.mini, more: !auto }); if (this.over) return;
    if (!auto) { const r = await runMini(this.root, id, people.map((p) => this.hud.seat(p)), t("Round {n}: mini-game", { n: s.round })); people.forEach((p, i) => (scores[p] = r[i])); }
    if (!this.over) this.session.send(s.turn, { type: "mini", scores });
  }
  /* ---- one panel for everything that happened ---- */
  private rep: { p: number; best: number; title: string; tone: "good" | "bad" | "gold" | ""; lines: Line[]; pic: Node | null; words: Reveal[] } | null = null; private had: { coins: number; xp: number }[] = [];
  private mark() { this.had = this.shown.map((v) => ({ coins: v.coins, xp: v.hero.xp })); }
  /** Adds a line. The weightiest one gives the panel its title and its colour. */
  private note(p: number, best: number, title: string, tone: "good" | "bad" | "gold" | "", line: Line | null, o: { pic?: Node; word?: Omit<Reveal, "best"> } = {}) {
    if (!this.rep) this.rep = { p, best: -1, title, tone, lines: [], pic: null, words: [] }; const x = this.rep; if (this.human(p)) x.p = p; if (line) x.lines.push(line); if (best > x.best) { x.best = best; x.title = title; x.tone = tone; if (o.pic) x.pic = o.pic; } else if (o.pic && !x.pic) x.pic = o.pic; if (o.word) x.words.push({ best, ...o.word });
  }
  /** Each big thing gets its own screen, then one page has everything. Something that matters to a person waits for a tap; the rest goes on by itself. */
  private async flush(s: GameState) {
    const x = this.rep; this.rep = null; if (!x) { this.mark(); return; } const v = this.shown[x.p], a = this.had[x.p], me = this.human(x.p); if (me) for (const w of x.words.sort((q, r) => q.best - r.best).slice(-4)) await this.scene({ id: "reveal", mood: w.mood ?? "gold", over: w.over, title: w.title, sub: w.sub, glyph: w.glyph, art: w.art, parts: w.chips?.length ? [h("p", { class: "fx" }, ...w.chips.map((c) => c.cloneNode(true)))] : [], sec: PACE.reveal, more: true }, x.p); if (this.over) return;
    if (this.later) { if (me) x.lines.push({ icon: "pass", text: this.later, tone: "note" }); this.later = ""; } await this.hud.result({ p: x.p, title: x.title, tone: x.tone, lines: x.lines.slice(-5), pic: x.pic, coins: [a.coins, v.coins], xp: s.players[x.p].kind === "human" ? [a.xp, v.hero.xp] : null }, me && x.best >= 2 ? 0 : resultTime(Math.min(5, x.lines.length))); this.mark(); this.weather();
  }
  private who(p: number, s: GameState) { return nameOf(s.players[p]); }
  private human1(p: Player) { return p.kind === "human"; }
  /** A computer traveler says something, not every time */
  private feel(p: number, e: string, s: GameState) { if (s.players[p].kind === "cpu" && Math.random() < 0.5) this.hud.react(p, e); }
  private some(not: number, s: GameState) { const C = s.players.filter((q) => q.kind === "cpu" && q.id !== not); return C.length ? C[Math.floor(Math.random() * C.length)].id : -1; }
  /** Passport and discovery of the day: only for people, and never in the way */
  private seen(p: Player, at: number) { const c = BOARD[at].place; if (!c || !this.human1(p)) return; const fresh = visit(c.key), found = discover(c.key); if (fresh) this.news++; if (found) this.note(p.id, 2, t("Discovery of the day!"), "gold", { icon: "star", text: `${t("Discovery of the day!")} ${placeName(c.key)}`, tone: "gold" }); else if (fresh) this.later = t("New passport stamp: {place} ({n} of {all})", { place: placeName(c.key), n: Object.keys(passport()).length, all: PLACES.length }); }
  /** a small thing that is only told together with a bigger one */
  private later = "";
  /** The two nearest to the finish are within 3 steps of each other, and at most 40 steps from it. Uses the real distance to the finish. Told once, on the card of the next round. */
  private race(s: GameState): string { if (s.round < 2) return ""; const [a, b] = s.players.map((p) => ({ p, n: this.hud.left(p.id) })).sort((x, y) => x.n - y.n), key = a.n <= 40 && b.n - a.n <= 3 ? [a.p.id, b.p.id].sort().join() : "", say = key && key !== this.close ? `${t("Close race!")} ${t("{a} and {b}: {d} apart", { a: nameOf(a.p), b: nameOf(b.p), d: num(b.n - a.n, "step") })}` : ""; this.close = key; return say; }
  /** Which locals have a quest for the person who plays */
  private quests() { const p = this.state.players[this.hud.focus()]; this.v.board.news(p?.kind === "human" ? REGIONS.filter((r) => offer(p.hero, r.key)).map((r) => r.key) : []); }
  private async play(e: GameEvent, s: GameState) {
    const { stage: st, board, tokens, dice } = this.v, hud = this.hud; if (e.t === "hotspots") { hud.hotNow = e.places; board.hot(e.places); return; }
    const v = this.shown[e.p], me = this.who(e.p, s), pl = s.players[e.p], up = () => hud.refresh(e.p);
    switch (e.t) {
      case "turn": {
        await this.flush(s); this.later = ""; this.asked = null; this.skip = false; this.pace(); const first = e.round !== this.roundNo, near = first ? this.race(s) : "", from = this.roundNo ? this.cur : -1, you = this.human(e.p); this.roundNo = e.round; this.cur = e.p; this.sync(s); this.mark(); this.hops = 0; this.gains = false;
        const set = () => { dice.hide(); hud.steps(null); board.unmark(); tokens.settle(); hud.turn(e.p, e.round); hud.busy(pl, t("Next up")); tokens.setActive(e.p, pl.chara); board.needs(v.stamps); const g = goal(v.pos, [...v.stamps, ...v.frozen]); board.target(g); this.quests(); this.guest(v.pos); this.radar(e.p, you); const way = this.onward(v.pos, g); this.stand(e.p, SHOT.turn, way); void tokens.face(e.p, way, 0.01); st.cut(); };
        if (first) { const f = hud.focus(), w = this.shown[f], to = goal(w.pos, [...w.stamps, ...w.frozen]); await this.scene({ id: "round", mood: "round", over: `ROUND ${String(e.round).padStart(2, "0")}`, title: t("Round {n}", { n: e.round }), sub: near || (to === START ? t("Race home to START!") : t("Head for the stamp of {place}", { place: placeName(to) })), sec: PACE.round, more: true, mid: set }); }
        if (!you || !first) await this.scene({ id: "next", mood: "next", over: you ? "NEXT" : "NEXT PLAYER", title: turnOf(pl), art: h("div", { class: "pass" }, from >= 0 && from !== e.p ? this.portrait(from) : null, from >= 0 && from !== e.p ? h("i", { class: "g" }, ic("walk")) : null, this.portrait(e.p)), sec: you ? PACE.next : PACE.cpu, more: you, mid: set }, e.p);
        if (you) this.greet = true; break; }
      case "income": { v.coins += e.n; up(); if (this.human(e.p)) sfx.plus(); this.mark(); break; }
      case "draw": { v.hand.push(...e.cards); break; }
      case "play": { v.hand = v.hand.filter((_, i) => !e.cards.includes(i)); v.tired = false; sfx.card(); this.walk = e.total; hud.busy(pl, t("Walks {n}", { n: num(e.total, "step") })); hud.steps(e.total); this.stand(e.p, SHOT.walk); await st.wait(1); break; }
      case "dice": { v.tired = false; sfx.roll(); await dice.roll(e.value, () => sfx.dice()); this.walk = e.value + (e.plus ?? 0); await this.scene({ id: "dice", mood: "turn", over: "DICE", title: e.plus ? `${e.value} + ${e.plus}` : String(e.value), sub: t("Walks {n}", { n: num(this.walk, "step") }), sec: PACE.number, mid: () => { dice.hide(); hud.busy(pl, t("Walks {n}", { n: num(this.walk, "step") })); hud.steps(this.walk); this.stand(e.p, SHOT.walk); st.cut(); } }, e.p); break; }
      case "back": { sfx.card(); await tokens.face(e.p, SPOT[this.ahead(s, e.p)]); break; }
      case "fork": { this.walk = e.left; this.stand(e.p, SHOT.fork); hud.steps(e.left); await this.sense(e.p); await st.wait(0.4); break; }
      case "step": { v.pos = e.to; this.seen(pl, e.to); board.unmark(); this.stand(e.p, SHOT.walk, this.further(e.from, e.to)); await tokens.hop(e.p, e.from, e.to, this.hops++, (k) => board.bump(e.to, k), stepTime(this.walk)); board.bump(e.to, 0); hud.steps(e.left); if (BOARD[e.to].place) hud.where(e.to); this.guest(e.to); if (this.human(e.p)) this.radar(e.p, true); break; }
      case "stamp": { v.stamps.push(e.city); v.frozen = v.frozen.filter((k) => k !== e.city); sfx.goal(); up(); board.needs(v.stamps); this.burst(SPOT[placeId(e.city)], 40); const name = placeName(e.city); this.note(e.p, 6, t("Stamp of {place}!", { place: name }), "gold", { icon: "city", text: t("{n} of 6 stamps", { n: v.stamps.length }), tone: "gold" }, { pic: hud.stampPic(e.city), word: { over: "STAMP GET", title: t("Stamp collected!"), sub: `${name} · ${t("{n} of 6 stamps", { n: v.stamps.length })}`, art: h("img", { class: "sight", src: this.v.pic.sight(e.city), alt: "" }) } }); board.target(goal(v.pos, [...v.stamps, ...v.frozen])); const r = this.some(e.p, s); if (r >= 0) this.feel(r, "👏", s); break; }
      case "coins": { v.coins += e.delta; up(); (e.delta > 0 ? sfx.plus : sfx.minus)(); if (!this.gains && e.p === this.cur && e.delta > 0) this.note(e.p, 1, t("Coins found!"), "gold", { icon: "coin", text: t("Coins on the road"), chips: [chip("coin", "+" + e.delta, "gold")], tone: "gold" }); break; }
      case "land": { hud.steps(null); board.unmark(); tokens.settle(); hud.where(v.pos); this.guest(v.pos); await this.arrive(e.p, s); break; }
      case "hot": { this.gains = true; this.feel(e.p, "🔥", s); sfx.goal(); this.burst(SPOT[v.pos], 70); this.note(e.p, 5, t("Hot spot!"), "gold", { icon: "hot", text: `${isYou(pl) ? t("You are first here.") : t("{n} is first here.", { n: me })} ${t(RARITY[e.rarity])}`, chips: effects({ c: e.coins, ...(v.photos.includes(e.place) ? {} : { photo: true as const }) }), tone: "gold" }, { word: { over: "HOT SPOT", title: t("Hot spot!"), sub: placeName(e.place), glyph: "hot", chips: [chip("coin", "+" + e.coins, "gold")] } }); await tokens.cheer(e.p, 1); break; }
      case "photo": { v.photos.push(e.place); this.closeUp(e.p, v.pos); this.flash(); sfx.photo(); this.note(e.p, 2, t("Souvenir photo"), "good", { icon: "camera", text: e.n % 3 ? t("Photo {n}", { n: e.n }) : t("Photo {n}: free ride!", { n: e.n }) }, { pic: hud.photoPic(e.p, e.place) }); await st.wait(0.5); break; }
      case "pass": { v.pass = e.on; if (e.on && !this.gains) { sfx.plus(); this.note(e.p, 1, t("Free ride"), "good", { icon: "pass", text: t("Your next bus, train, ferry or balloon.") }); } break; }
      case "tired": { v.tired = true; break; }
      case "event": { if (this.rep && this.human(e.p)) await this.flush(s); this.gains = false; const x = s.event ? eventNow(s) : null, near = localOf(e.id); this.asked = x ? { title: x.title, labels: x.answers.map((a) => a.label) } : null; this.weather(near?.sky); this.closeUp(e.p, v.pos); if (!this.human(e.p)) await this.intro(s); break; }
      case "answer": { this.gains = true; const tone = e.good ? "good" : "bad"; const other = e.who === undefined ? "" : this.who(e.who, s); this.feel(e.p, e.good ? "👏" : "😱", s); (e.good ? sfx.plus : sfx.minus)(); this.note(e.p, 3, t(e.good ? "It went well!" : "Bad luck…"), tone, { icon: e.good ? "smile" : "tired", text: (this.human(e.p) || !this.asked ? "" : `${t(this.asked.labels[e.i], { who: other })} → `) + t(e.text, { who: other }), chips: effects(e.fx), tone }); await (e.good ? tokens.cheer(e.p, 0.9) : tokens.slump(e.p)); break; }
      case "ride": { this.gains = false; board.unmark(); dice.hide(); hud.steps(null); hud.busy(pl, t("On the way to {place}", { place: placeName(e.to) })); await tokens.ride(e.p, e.mode, e.from, e.to); v.pos = e.to; this.mark(); this.seen(pl, e.to); up(); hud.where(e.to); this.guest(e.to); this.stand(e.p, SHOT.turn); this.radar(e.p); await st.wait(0.5); await this.arrive(e.p, s); break; }
      case "gift": { this.gains = true; sfx.goal(); this.note(e.p, 2, t("Welcome reward"), "gold", { icon: "gift", text: t("A sure gift for your first game."), chips: [chip("coin", "+" + e.coins, "gold")], tone: "gold" }); break; }
      case "talk": { v.hero = structuredClone(pl.hero); up(); const l = localIn(e.region), mine = this.human(e.p); this.gains = true; sfx.plus(); this.note(e.p, mine ? 3 : 1, t(l.name), "good", { icon: "talk", text: mine ? t({ quest: "I knew I could count on you!", tip: "Take the quiet road. Trust me.", buy: "Good choice. Safe travels!", gift: "For me? You are a true friend!" }[e.kind]) : t("{a} talks with {b}", { a: me, b: t(l.name) }), chips: e.kind === "tip" || e.kind === "gift" ? [chip("card", "+" + (e.kind === "tip" ? 1 : 2), "ink")] : [] }, { pic: h("img", { class: "npcpic", src: this.v.pic.portrait(localLook(l)), alt: "" }) }); this.quests(); await this.teach(e.p, t(l.name)); break; }
      case "item": { v.hero = structuredClone(pl.hero); if (!e.on) v.tired = pl.tired; up(); if (!e.on && this.asked) break; sfx.plus(); this.gains = true; const n = t(ITEMS[e.item].name); this.note(e.p, 4, e.on ? t("Got: {item}", { item: n }) : t("Used: {item}", { item: n }), "good", { icon: ITEM_ICON[e.item], text: e.full ? t("The bag is full: 1 coin instead.") : `${n}${lang() === "ja" ? "：" : ": "}${t(ITEMS[e.item].note)}`, tone: "good" }, e.on && !e.full ? { word: { mood: "good", over: "ITEM GET", title: n, sub: t(ITEMS[e.item].note), glyph: ITEM_ICON[e.item] } } : {}); break; }
      case "quest": {
        v.hero = structuredClone(pl.hero); const q = questOf(e.id), line = (text: string, chips: HTMLElement[] = [], tone: Line["tone"] = undefined): Line => ({ icon: "quest", text, chips, tone }); up(); if (e.step === "on") { this.note(e.p, 2, t("Quest progress"), "good", line(`${t(q.name)} ${e.n}/${q.goal.n}`)); break; }
        if (e.step === "new") { this.note(e.p, 5, t("New quest"), "good", line(`${t(q.name)}${lang() === "ja" ? "：" : ": "}${t(q.text)}`, reward(q).filter((x): x is HTMLElement => !!x)), { word: { mood: "good", over: "NEW QUEST", title: t(q.name), sub: t(q.text), glyph: "quest", chips: reward(q).filter((x): x is HTMLElement => !!x) } }); break; }
        v.coins += e.coins; up(); sfx.goal(); this.burst(SPOT[v.pos], 40); this.note(e.p, 7, t("Quest complete!"), "gold", line(t(q.name) + (e.bonus ? ` (${t("+{n} for the last place", { n: e.bonus })})` : ""), [chip("coin", "+" + e.coins, "gold"), ...reward(q).slice(1).filter((x): x is HTMLElement => !!x)], "gold"), { word: { over: "QUEST CLEAR", title: t("Quest complete!"), sub: t(q.name), glyph: "quest", chips: [chip("coin", "+" + e.coins, "gold"), ...reward(q).slice(1).filter((x): x is HTMLElement => !!x)] } }); break; }
      case "level": { v.hero = structuredClone(pl.hero); up(); sfx.goal(); this.burst(tokens.list[e.p].position, 50); this.note(e.p, 8, t("Level {n}!", { n: e.level }), "gold", { icon: "star", text: levelText(e.level), tone: "gold" }, { word: { over: "LEVEL UP", title: t("Level {n}!", { n: e.level }), sub: levelText(e.level), art: this.portrait(e.p) } }); await tokens.cheer(e.p, 0.9); break; }
      case "trick": {
        const a = { a: me, b: this.who(e.to, s) }, T = TRICK[e.kind], mine = this.human(e.p) || this.human(e.to), title = e.kind === "steal" ? t("{a} tries to steal from {b}", a) : e.kind === "block" ? t("{a} tries to block {b}", a) : e.kind === "revenge" ? t("{a} takes revenge on {b}", a) : t("{a} tries to pass the bomb to {b}", a); this.gains = true; this.stand(e.to, SHOT.turn); await this.scene({ id: "event", mood: "event", over: e.kind.toUpperCase(), title, sub: t("{p} chance", { p: pct(T.p) }), glyph: e.kind === "pass" ? "bomb" : "chance", sec: PACE.event }, e.p);
        (e.good ? sfx.plus : sfx.minus)(); const back = e.good && e.kind !== "revenge" && this.human(e.to) ? " " + t("You may take revenge on your turn: free, {p} chance.", { p: pct(TRICK.revenge.p) }) : "", hurt = this.human(e.to) && !this.human(e.p); this.note(hurt ? e.to : e.p, mine ? 3 : 1, t(e.good ? "Success!" : "It failed."), e.good === hurt ? "bad" : "good", { icon: e.good ? "coin" : "tired", text: (!e.good ? t("Nothing happens to {b}.", a) : e.kind === "block" ? t("{b} may only play 1 card on the next move.", a) : e.kind === "pass" ? t("{b} has the bomb now.", a) : t("{n} taken from {b}.", { ...a, n: num(e.coins, "coin") })) + back }); this.feel(e.to, e.good ? "😭" : "😂", s); await st.wait(0.5); this.sync(s); this.stand(e.p, SHOT.turn); break; }
      case "swap": { sfx.jet(); st.shot(SPOT[e.b], SHOT.turn); await tokens.swap(e.p, e.to, e.a, e.b); v.pos = e.b; this.shown[e.to].pos = e.a; up(); hud.refresh(e.to); hud.where(v.pos); this.feel(e.to, "😱", s); this.note(this.human(e.to) && !this.human(e.p) ? e.to : e.p, 3, t("Trade places"), "", { icon: "swap", text: t("{a} and {b} trade places", { a: me, b: this.who(e.to, s) }) }); break; }
      case "freeze": { v.cold = true; up(); break; }
      case "frozen": { v.frozen.push(e.city); up(); this.note(e.p, 4, placeName(e.city), "bad", { icon: "freeze", text: t("Frozen: the stamp arrives at the end of the next turn."), tone: "bad" }); break; }
      case "bomb": { v.bomb = e.on; up(); if (!e.on && s.players[e.p].bomb === 0 && BOARD[v.pos].kind === "rest") { sfx.plus(); this.note(e.p, 2, t("The bomb is gone."), "good", { icon: "bomb", text: t("A REST space makes you safe."), tone: "good" }); } break; }
      case "boom": { v.bomb = false; v.coins -= e.coins; up(); sfx.minus(); this.closeUp(e.p, v.pos); this.note(e.p, 5, t("Boom!"), "bad", { icon: "bomb", text: t("The time bomb went off."), chips: [chip("coin", "−" + e.coins, "bad")], tone: "bad" }); this.feel(e.p, "😱", s); await tokens.slump(e.p); break; }
      case "mini": break;
      case "minigame": this.prize = e; break;
      case "payout": {
        const m = this.prize, before = this.shown.map((x) => x.coins); this.shown.forEach((x, i) => { x.coins += e.pay[i] + (e.kind === "round" && m ? m.pay[i] : 0); hud.refresh(i); }); if (e.kind === "final" || !m) { sfx.plus(); this.mark(); await this.scene({ id: "payout", mood: "gold", over: "PAYOUT", title: t("Final payout"), glyph: "coin", parts: e.pay.map((n, i) => h("p", { class: "line" }, this.portrait(i), h("span", {}, this.who(i, s)), h("b", {}, "+" + n))), sec: PACE.payout }); break; }
        this.prize = null; sfx.goal(); this.sync(s); const w = m.ranks.indexOf(1); this.feel(w, "🔥", s); const rows: Row[] = s.players.map((p, i) => ({ seat: hud.seat(p.id), raw: m.scores[i], auto: m.auto[i], rank: m.ranks[i], pay: m.pay[i], place: e.ranks[i], bonus: e.pay[i], before: before[i], after: this.shown[i].coins })); await miniResult(m.id, m.round, rows); this.mark(); break; }
      case "win": { hud.steps(null); dice.hide(); tokens.settle(); await this.ending(e.ranking, s); }
    }
  }
  private walk = 1;
  /** The local of this town looks at the traveler */
  private guest(pos: number) { this.v.board.guest = BOARD[pos].place ? { id: pos, at: this.v.tokens.list[this.cur].position } : null; }
  private asked: { title: string; labels: string[] } | null = null;
  /** Things that change without an event of their own */
  private sync(s: GameState) { s.players.forEach((p, i) => { const v = this.shown[i]; v.shield = p.shield > 0; v.revenge = p.revenge; v.cold = p.freeze > 0; v.bomb = p.bomb > 0; v.hero = structuredClone(p.hero); this.hud.refresh(i); }); }
  private ahead(s: GameState, p: number) { const q = s.players[p]; return leadsTo(q.from!, q.pos).ids[2] ?? q.pos; }
  private closeUp(p: number, id: number) { void this.v.tokens.toCamera(p, 0.25); const { stage, tokens } = this.v, at = tokens.list[p].position; if (BOARD[id].place) { const c = scene(id, at); stage.shot(c, { ...SHOT.event, yaw: behind(c.clone().sub(at)) }); } else this.stand(p, { view: 2.2, pitch: 0.24 }); }
  private flash() { const f = h("div", { class: "flash" }); this.root.append(f); setTimeout(() => f.remove(), 400); }
  /** confetti */
  private burst(at: THREE.Vector3, n: number) {
    const { stage } = this.v, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.08), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n), o = new THREE.Object3D(), P = Array.from({ length: n }, () => ({ v: new THREE.Vector3().randomDirection().multiplyScalar(1.5).add(new THREE.Vector3(0, 2.6 + Math.random() * 1.8, 0)), r: Math.random() * 9 })), col = [...CHARA.map((c) => c.color), "#ffffff"]; P.forEach((_, i) => m.setColorAt(i, new THREE.Color(col[i % 5]))); m.frustumCulled = false; stage.scene.add(m);
    void stage.tween(1.8, (t) => { const x = t * 1.8; P.forEach((p, i) => { o.position.copy(at).addScaledVector(p.v, x * 0.85); o.position.y += 0.5 - 1.7 * x * x; o.rotation.set(p.r + x * 6, x * 5, p.r); o.scale.setScalar(Math.min(1, (1 - t) * 4)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }).then(() => { stage.scene.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); });
  }
  private async ending(rank: number[], s: GameState) {
    const { stage, tokens, board } = this.v, w = s.players[rank[0]]; this.hud.map(false); tokens.setActive(-1); board.target(null); board.unmark(); stage.speed = 1; this.closeUp(w.id, START); sfx.win(); this.burst(SPOT[START], 110); await tokens.cheer(w.id, 1.8); if (this.human(w.id)) { this.shown[w.id].pos = START; await this.sense(w.id); } await this.scene({ id: "goal", mood: "gold", over: "GOAL", title: isYou(w) ? t("You win Hot Spot Hunt!") : t("{n} wins Hot Spot Hunt!", { n: nameOf(w) }), art: this.portrait(w.id), me: CHARA[w.chara].color, sec: PACE.goal, more: true }); if (this.over) return;
    const news = this.news; endScreen(this.root, s, rank, { face: (p) => this.hud.face(p), news, again: () => { this.shut(); this.again(); }, title: () => this.leave() }); void curtain.open();
  }
}
