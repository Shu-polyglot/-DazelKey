import "@fontsource-variable/grandstander/wght.css";
import "./style.css";
import * as THREE from "three";
import { BOARD, cityAt, ORDER, START } from "./core/board.ts";
import { flightTo } from "./core/game.ts";
import type { Action, CityKey, GameEvent, GameState, PlayerSetup, Result } from "./core/types.ts";
import { LocalSession } from "./session/local.ts";
import type { Session } from "./session/session.ts";
import { sfx } from "./audio.ts";
import { BoardView, FONT, spaceAt, spaceN } from "./view/board.ts";
import { Dice } from "./view/dice.ts";
import { landmark } from "./view/landmarks.ts";
import { CLOSE, FULL, Stage } from "./view/stage.ts";
import { Tokens } from "./view/tokens.ts";
import { CHARA, makeTraveler } from "./view/travelers.ts";
import { h, icon } from "./ui/dom.ts";
import { Hud, type Shown } from "./ui/hud.ts";
import { titleScreen } from "./ui/title.ts";

const ui = document.getElementById("ui")!;
boot().catch((e) => { console.error(e); ui.replaceChildren(h("p", { class: "boot" }, "The 3D view could not start. Please update your browser or try another device.")); });

interface View { stage: Stage; board: BoardView; tokens: Tokens; dice: Dice; faces: string[]; sights: Record<CityKey, string> }
async function boot() {
  await Promise.race([Promise.all([document.fonts.load(`800 40px ${FONT}`), document.fonts.load(`900 40px ${FONT}`)]), new Promise((r) => setTimeout(r, 4000))]); await new Promise((r) => setTimeout(r, 30));
  const stage = new Stage(document.getElementById("stage")!), board = new BoardView(stage), tokens = new Tokens(stage), dice = new Dice(stage); stage.scene.add(board.group);
  const faces = CHARA.map((_, i) => { const g = makeTraveler(i); g.rotation.y = 0.3; return photo(stage, g, 0.72, 0.62); }), sights = Object.fromEntries(ORDER.map((k) => { const g = landmark(k); g.rotation.y = 0.45; return [k, photo(stage, g, 0.72, 2.25, 0.35)]; })) as Record<CityKey, string>, view = { stage, board, tokens, dice, faces, sights };
  const title = () => { dice.hide(); board.target(null); tokens.setup([0, 1, 2, 3], [START, START, START, START]); stage.layout("title"); stage.orbit(); titleScreen(ui, faces, play); }, play = (p: PlayerSetup[], seed?: number) => { const d = new Director(view, new LocalSession(p, seed), title); if (debug) (window as any).G.director = d; return d; };
  const debug = new URLSearchParams(location.search).has("debug"); if (debug) Object.assign(window, { G: { ...view, play } }); title();
}

/** Small transparent portrait for buttons and stamps */
function photo(stage: Stage, g: THREE.Object3D, y: number, size: number, tip = 0.08) {
  const N = 224, s = new THREE.Scene(), c = new THREE.PerspectiveCamera(20, 1, 0.1, 60), rt = new THREE.WebGLRenderTarget(N, N, { samples: 4, colorSpace: THREE.SRGBColorSpace }), buf = new Uint8Array(N * N * 4), r = stage.renderer, l = new THREE.DirectionalLight("#fff6e6", 2.6), d = size / 2 / Math.tan(Math.PI / 18); l.position.set(-2, 3, 4);
  s.add(g, l, new THREE.HemisphereLight("#ffffff", "#ffd9c2", 1.9)); c.position.set(0, y + Math.sin(tip) * d, Math.cos(tip) * d); c.lookAt(0, y, 0); r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, N, N, buf); r.setRenderTarget(null); rt.dispose(); g.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  const o = document.createElement("canvas"); o.width = o.height = N; const x = o.getContext("2d")!, im = x.createImageData(N, N); for (let i = 0; i < N; i++) im.data.set(buf.subarray((N - 1 - i) * N * 4, (N - i) * N * 4), i * N * 4); x.putImageData(im, 0, 0); return o.toDataURL();
}

/** Replays what the session reports, one event at a time, then waits for the next move */
class Director {
  private q: Result[] = []; private busy = false; private hud: Hud; private shown: Shown[]; private hops = 0; private fast = false; private v: View; private session: Session; private exit: () => void; private over = false;
  constructor(v: View, session: Session, exit: () => void) {
    this.v = v; this.session = session; this.exit = exit; const s = session.state, { stage, tokens } = v; stage.speed = 1;
    this.hud = new Hud(ui, v.faces, v.sights, () => this.leave(), () => { this.fast = !this.fast; this.pace(session.state.turn); return this.fast; }); this.hud.mount(s); this.shown = s.players.map((p) => ({ tickets: p.tickets, stamps: [], pos: START })); this.shown.forEach((x, i) => this.hud.show(i, x));
    tokens.setup(s.players.map((p) => p.chara), s.players.map((p) => p.pos)); stage.layout("game"); session.onResult = (r) => { this.q.push(r); void this.drain(); }; void this.opening();
  }
  get state() { return this.session.state; }
  private leave() { this.over = true; this.v.stage.speed = 1; this.exit(); }
  private pace(p: number) { this.v.stage.speed = (this.fast ? 2.2 : 1) * (this.session.seats.includes(p) ? 1 : 1.3); }
  private async opening() { const { stage } = this.v; this.busy = true; this.hud.turn(-1, 1, this.shown[0]); stage.shot(spaceN(START), FULL); await stage.wait(0.5); const off = this.hud.say("goal-say", "Collect all 6 stamps!", "Then be first back at START."); await stage.wait(2); off(); this.busy = false; if (!this.over) this.session.start(); }
  private async drain() { if (this.busy) return; this.busy = true; let last: Result | undefined; while (this.q.length && !this.over) { last = this.q.shift()!; for (const e of last.events) { if (this.over) break; await this.play(e, last.state); } } this.busy = false; if (last && !this.over) this.prompt(last.state); }
  private prompt(s: GameState) {
    if (s.phase === "over") return; const p = s.players[s.turn], { dice, stage } = this.v; dice.ready();
    if (this.session.seats.includes(p.id)) this.hud.roll(p, (a: Action) => this.session.send(p.id, a)); else { this.hud.waiting(p); void stage.wait(0.6).then(() => { if (!this.over) this.session.ready(); }); }
  }
  private who(p: number, s: GameState) { return s.players[p].name; }
  private async play(e: GameEvent, s: GameState) {
    const { stage: st, board, tokens, dice } = this.v, hud = this.hud, v = this.shown[e.p], me = this.who(e.p, s), chara = s.players[e.p].chara;
    switch (e.t) {
      case "turn": { this.pace(e.p); this.hops = 0; hud.steps(null); hud.clear(); hud.turn(e.p, e.round, v); tokens.setActive(e.p, chara); board.target(flightTo(s.players[e.p])); st.shot(tokens.pos(e.p), FULL); await st.wait(0.6); break; }
      case "dice": { hud.clear(); sfx.roll(); await dice.roll(e.value, () => sfx.dice()); await dice.away(); if (e.boost) { const off = hud.say("rest-say", `${e.value} + ${e.boost}`, "Well rested!"); await st.wait(0.8); off(); } hud.steps(e.value + e.boost); st.shot(tokens.pos(e.p), CLOSE); await st.wait(0.15); break; }
      case "step": { v.pos = e.to; await tokens.hop(e.p, e.from, e.to, this.hops++, (k) => board.bump(e.to, k)); board.bump(e.to, 0); hud.steps(e.left); break; }
      case "stamp": { v.stamps.push(e.city); sfx.photo(); hud.show(e.p, v); hud.passport(v); this.burst(spaceAt(cityAt(e.city)), 40); const off = hud.stamp(e.city, me === "You" ? "You have" : `${me} has`, v.stamps.length); board.target(flightTo(s.players[e.p])); await st.wait(1.25); off(); break; }
      case "tickets": { v.tickets += e.delta; hud.show(e.p, v); (e.delta > 0 ? sfx.plus : sfx.minus)(); if (e.p === s.turn || s.phase === "over" || e.p === tokens.active) { const off = hud.say(e.delta > 0 ? "ticket-say" : "bad-say", `${e.delta > 0 ? "+" : "−"}${Math.abs(e.delta)} ${Math.abs(e.delta) === 1 ? "ticket" : "tickets"}`, "", icon.ticket()); await st.wait(0.8); off(); } break; }
      case "land": { hud.steps(null); tokens.settle(); st.shot(tokens.pos(e.p), CLOSE); if (e.kind === "city" || e.kind === "start") break; if (e.kind === "festival") { const off = hud.say("fest-say", "Festival!", "Tickets for everyone."); sfx.goal(); this.burst(spaceAt(v.pos), 70); await tokens.party(); off(); } else if (e.kind === "rest") { const off = hud.say("rest-say", "Rest", "Next roll +2."); sfx.card(); await st.wait(1.1); off(); } else if (e.kind === "chance") await st.wait(0.15); break; }
      case "card": { sfx.card(); const off = hud.say(e.good ? "card-say" : "bad-say", e.title, e.text, h("i", { class: "q" }, "?")); await st.wait(1.6); off(); break; }
      case "fly": { hud.clear(); hud.steps(null); dice.hide(); const off = hud.say("fly-say", `Flying to ${BOARD[e.to].city?.name ?? "START"}`, "", icon.plane()); const t = tokens.fly(e.p, e.to, chara); await st.wait(1.1); off(); await t; v.pos = e.to; await st.wait(0.2); break; }
      case "win": { hud.steps(null); hud.clear(); dice.hide(); tokens.settle(); await this.ending(e.ranking, s); }
    }
  }
  /** confetti */
  private burst(at: THREE.Vector3, n: number) {
    const { stage } = this.v, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.065), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n), up = at.clone().normalize(), o = new THREE.Object3D(), P = Array.from({ length: n }, () => ({ v: new THREE.Vector3().randomDirection().multiplyScalar(1.3).addScaledVector(up, 2.4 + Math.random() * 1.6), r: Math.random() * 9 })), col = [...CHARA.map((c) => c.color), "#ffffff"]; P.forEach((_, i) => m.setColorAt(i, new THREE.Color(col[i % 5]))); m.frustumCulled = false; stage.scene.add(m);
    void stage.tween(2, (t) => { const x = t * 2; P.forEach((p, i) => { o.position.copy(at).addScaledVector(p.v, x * 0.8).addScaledVector(up, 0.5 - 1.6 * x * x); o.rotation.set(p.r + x * 6, x * 5, p.r); o.scale.setScalar(Math.min(1, (1 - t) * 4)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }).then(() => { stage.scene.remove(m); m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); });
  }
  private async ending(rank: number[], s: GameState) {
    const { stage, tokens, board, faces } = this.v, w = s.players[rank[0]]; tokens.setActive(-1); board.target(null); stage.speed = 1; stage.shot(tokens.pos(w.id), CLOSE, 0.75); sfx.win(); await stage.wait(0.5); this.burst(tokens.list[w.id].position.clone(), 110); await tokens.cheer(w.id, 1.5); this.burst(tokens.list[w.id].position.clone(), 90); await stage.wait(0.5); if (this.over) return;
    ui.append(h("div", { class: "modal end", role: "dialog", "aria-modal": "true", "aria-label": "Results" }, h("div", { class: "box", style: `--c:${CHARA[w.chara].color}` }, h("img", { class: "champ", src: faces[w.chara], alt: "" }), h("h2", {}, w.name === "You" ? "You win the World Fest!" : `${w.name} wins the World Fest!`),
      h("ol", {}, ...rank.map((i, k) => { const p = s.players[i]; return h("li", { style: `--c:${CHARA[p.chara].color}` }, h("b", {}, String(k + 1)), h("img", { src: faces[p.chara], alt: "" }), h("span", {}, p.name), h("i", {}, `${p.stamps.length}/6 stamps`)); })), h("button", { class: "big", type: "button", onclick: () => { sfx.tap(); this.leave(); } }, "Play again"))));
    (ui.querySelector(".end .big") as HTMLElement).focus();
  }
}
