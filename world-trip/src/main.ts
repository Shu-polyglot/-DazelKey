import "@fontsource/m-plus-rounded-1c/500.css";
import "@fontsource/m-plus-rounded-1c/800.css";
import "./style.css";
import * as THREE from "three";
import { BOARD, START } from "./core/board.ts";
import { ITEM_NAME, ITEM_TEXT } from "./core/game.ts";
import type { GameEvent, GameState, PlayerSetup, Result } from "./core/types.ts";
import { LocalSession } from "./session/local.ts";
import type { Session } from "./session/session.ts";
import { sfx } from "./audio.ts";
import { BoardView, spaceAt, spaceN } from "./view/board.ts";
import { Dice } from "./view/dice.ts";
import { CHARA, makePiece } from "./view/pieces.ts";
import { Stage } from "./view/stage.ts";
import { Tokens } from "./view/tokens.ts";
import { h, icon } from "./ui/dom.ts";
import { Hud, starsText, type Shown } from "./ui/hud.ts";
import { titleScreen } from "./ui/title.ts";

const ui = document.getElementById("ui")!;
boot().catch((e) => { console.error(e); ui.replaceChildren(h("p", { class: "boot" }, "3Dの表示を始められませんでした。ブラウザを新しくするか、別の端末でお試しください。")); });

async function boot() {
  const names = BOARD.flatMap((s) => (s.city ? [s.city.name] : [])).join("");
  await Promise.race([document.fonts.load('800 44px "M PLUS Rounded 1c"', names), new Promise((r) => setTimeout(r, 4000))]);
  await new Promise((r) => setTimeout(r, 30));
  const stage = new Stage(document.getElementById("stage")!), board = new BoardView(), tokens = new Tokens(stage), dice = new Dice(stage);
  stage.scene.add(board.group); stage.every((dt) => board.update(dt));
  const faces = CHARA.map((_, i) => portrait(stage, i));
  const title = () => { tokens.clear(); dice.hide(); board.setDest(BOARD.findIndex((s) => s.city?.key === "paris")); stage.lift = innerWidth < innerHeight ? 0.2 : 0; stage.orbit(34); titleScreen(ui, faces, (p, r) => play(p, r)); };
  const play = (setup: PlayerSetup[], rounds: number) => new Director(stage, board, tokens, dice, faces, new LocalSession(setup, rounds), title);
  stage.shot(spaceN(START), 34, 0.12); stage.cut(); title();
  if (new URLSearchParams(location.search).has("debug")) Object.assign(window, { G: { stage, board, tokens, play } });
}

/** 選択画面用の顔写真 */
function portrait(stage: Stage, ch: number) {
  const s = new THREE.Scene(), g = makePiece(ch), c = new THREE.PerspectiveCamera(24, 1, 0.1, 10), rt = new THREE.WebGLRenderTarget(192, 192, { samples: 4, colorSpace: THREE.SRGBColorSpace }), buf = new Uint8Array(192 * 192 * 4), r = stage.renderer;
  const l = new THREE.DirectionalLight("#fff", 2.4); l.position.set(-2, 3, 4); s.add(g, l, new THREE.HemisphereLight("#fff", "#cde", 2)); g.rotation.y = 0.25; c.position.set(0, 0.72, 2.35); c.lookAt(0, 0.6, 0);
  r.setRenderTarget(rt); r.setClearColor(0, 0); r.clear(); r.render(s, c); r.readRenderTargetPixels(rt, 0, 0, 192, 192, buf); r.setRenderTarget(null); rt.dispose();
  const o = document.createElement("canvas"); o.width = o.height = 192; const x = o.getContext("2d")!, d = x.createImageData(192, 192); for (let y = 0; y < 192; y++) d.data.set(buf.subarray((191 - y) * 768, (192 - y) * 768), y * 768); x.putImageData(d, 0, 0); return o.toDataURL();
}

/** Session から届く「起きたこと」を順番に演出し、終わったら次の操作を待つ */
class Director {
  private q: Result[] = []; private busy = false; private hud: Hud; private shown: Shown[] = []; private dest = 0; private hops = 0; private album: { p: number; img: string }[] = []; private shot = ""; private fast = false;
  private stage: Stage; private board: BoardView; private tokens: Tokens; private dice: Dice; private faces: string[]; private session: Session; private exit: () => void;
  constructor(stage: Stage, board: BoardView, tokens: Tokens, dice: Dice, faces: string[], session: Session, exit: () => void) {
    this.stage = stage; this.board = board; this.tokens = tokens; this.dice = dice; this.faces = faces; this.session = session; this.exit = exit;
    const s = session.state; this.hud = new Hud(ui, faces, () => location.reload(), () => { this.fast = !this.fast; this.pace(this.turnOf()); return this.fast; }); this.hud.mount(s); this.dest = s.dest;
    this.shown = s.players.map((p) => ({ coins: p.coins, stars: 0, photos: 0, items: [], pos: START })); s.players.forEach((_, i) => this.hud.show(i, this.shown[i])); board.setDest(s.dest); tokens.setup(s.players.map((p) => p.chara), s.players.map((p) => p.pos));
    session.onResult = (r) => { this.q.push(r); void this.drain(); }; stage.lift = innerWidth < innerHeight ? 0.05 : 0.02; void this.opening();
  }
  private turnOf() { return this.session.state.turn; }
  private pace(p: number) { this.stage.speed = (this.fast ? 2 : 1) * (this.session.seats.includes(p) ? 1 : 1.25); }
  private async opening() { this.busy = true; this.hud.destination(this.dest, START); await this.showDest("最初の目的地"); this.busy = false; this.session.start(); }
  private async showDest(head: string) { const c = BOARD[this.dest].city!; this.stage.shot(spaceN(this.dest), 15, 0.62); await this.stage.wait(0.7); const off = this.hud.say("dest-say", c.name, `${c.country}・${c.spot}`, h("em", {}, head)); sfx.card(); await this.stage.wait(1.9); off(); }
  private async drain() { if (this.busy) return; this.busy = true; let last: Result | undefined; while (this.q.length) { last = this.q.shift()!; for (const e of last.events) await this.play(e, last.state); } this.busy = false; if (last) this.prompt(last.state); }
  private prompt(s: GameState) {
    if (s.phase === "over") return; const p = s.players[s.turn], mine = this.session.seats.includes(s.turn), send = (a: Parameters<Session["send"]>[1]) => this.session.send(p.id, a);
    if (!mine) { if (s.phase === "branch") this.board.showArrows(p.pos, [...BOARD[p.pos].next]); void this.stage.wait(s.phase === "roll" ? 0.55 : 0.75).then(() => { this.board.hideArrows(); this.session.ready(); }); if (s.phase === "roll") { this.dice.ready(1); this.hud.waiting(p); } return; }
    if (s.phase === "roll") { this.dice.ready(1); this.hud.roll(p, this.session.seats.length > 1, send); }
    else if (s.phase === "branch") { this.hud.steps(s.steps); this.stage.shot(this.tokens.pos(p.id), 14, 0.5); this.board.showArrows(p.pos, [...BOARD[p.pos].next]); this.hud.branch(p, s.dest, (a) => { this.board.hideArrows(); this.stage.shot(this.tokens.pos(p.id), 11.5, 0.72); send(a); }); }
    else { this.shot = this.photo(p.id, p.pos); this.hud.buy(p, this.shown[p.id].coins, this.shot, send); }
  }
  /** 名所の前にコマを立たせて撮る */
  private photo(p: number, at: number) {
    const m = this.board.marks[at], n = m.position.clone().normalize(), north = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize(), east = new THREE.Vector3().crossVectors(north, n).normalize(), g = makePiece(this.session.state.players[p].chara);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(east, n, north.clone().negate())); g.position.copy(m.position).addScaledVector(east, 0.62).addScaledVector(north, -0.85).addScaledVector(n, 0.05); g.scale.setScalar(0.85); this.stage.scene.add(g); this.tokens.list.forEach((t) => (t.visible = false)); this.board.labels.visible = false; const ring = this.tokens.active; this.tokens.hideRing();
    const eye = m.position.clone().addScaledVector(n, 0.62), url = this.stage.snap(eye, n, m.position.clone().addScaledVector(n, 1.35).addScaledVector(north, -4.3)); this.stage.scene.remove(g); this.tokens.list.forEach((t) => (t.visible = true)); this.board.labels.visible = true; this.tokens.active = ring; return url;
  }
  private async play(e: GameEvent, s: GameState) {
    const st = this.stage, hud = this.hud, who = "p" in e ? s.players[e.p] : null, v = "p" in e ? this.shown[e.p] : null!;
    switch (e.t) {
      case "round": { hud.round(e.left); if (e.left <= 2 && s.maxRounds > 2) { const off = hud.say(e.left === 1 ? "last" : "last", e.left === 1 ? "最後のターン！" : "のこり2ターン！", "青と赤のマスが2倍"); sfx.card(); await st.wait(1.5); off(); } break; }
      case "turn": { this.pace(e.p); this.hops = 0; hud.turn(e.p); hud.steps(null); this.tokens.active = e.p; hud.destination(this.dest, v.pos); st.shot(this.tokens.pos(e.p), 12.5, 0.7); await st.wait(0.65); break; }
      case "use": { v.items.splice(v.items.indexOf(e.item), 1); const off = hud.say("item-say", ITEM_NAME[e.item], `${who!.name}が使った！`); sfx.card(); this.dice.hide(); await st.wait(0.9); off(); break; }
      case "dice": { hud.clear(); sfx.roll(); const t = this.dice.roll(e.values); setTimeout(() => sfx.dice(), 640 / st.speed); await t; await this.dice.away(); hud.steps(e.values.reduce((a, b) => a + b, 0)); st.shot(this.tokens.pos(e.p), 11.5, 0.72); break; }
      case "step": { v.pos = e.to; await this.tokens.hop(e.p, e.from, e.to, this.hops++, (k) => this.board.bump(e.to, k)); hud.steps(e.left); hud.destination(this.dest, e.to); break; }
      case "home": { v.coins += e.coins; hud.show(e.p, v); sfx.plus(); hud.floatText(`東京とうちゃく +${e.coins}`, true); await st.wait(0.7); break; }
      case "coins": { this.tokens.settle(e.p); v.coins += e.delta; hud.show(e.p, v); (e.delta > 0 ? sfx.plus : sfx.minus)(); hud.floatText(`${s.players.length > 1 && e.p !== this.tokens.active ? who!.name + " " : ""}コイン ${e.delta > 0 ? "+" : "−"}${Math.abs(e.delta)}`, e.delta > 0); await st.wait(0.75); break; }
      case "item": { v.items.push(e.item); sfx.card(); const off = hud.say("item-say", ITEM_NAME[e.item], ITEM_TEXT[e.item], h("em", {}, `${who!.name}が手に入れた`)); await st.wait(1.5); off(); break; }
      case "card": { this.tokens.settle(e.p); sfx.card(); const off = hud.say(e.good ? "card-say" : "card-say bad", e.title, e.text); await st.wait(2); off(); break; }
      case "warp": { hud.clear(); hud.steps(null); this.dice.hide(); await this.tokens.fly(e.p, e.to, who!.chara); v.pos = e.to; hud.destination(this.dest, e.to); await st.wait(0.4); break; }
      case "goal": {
        hud.steps(null); sfx.goal(); this.burst(spaceAt(e.at)); v.stars += e.stars; hud.show(e.p, v); const off = hud.say("goal-say", `${BOARD[e.at].city!.name}に到着！`, `${who!.name}に${starsText(e.stars)}`, h("img", { src: this.faces[who!.chara], alt: "" })); await this.tokens.cheer(e.p); await st.wait(1.1); off();
        this.dest = e.next; this.board.setDest(e.next); await this.showDest("つぎの目的地"); st.shot(this.tokens.pos(e.p), 11.5, 0.72); await st.wait(0.7); hud.destination(this.dest, v.pos); break;
      }
      case "photo": {
        const img = this.shot || this.photo(e.p, e.at), c = BOARD[e.at].city!; this.shot = ""; this.album.push({ p: e.p, img }); sfx.photo(); const fl = h("div", { class: "flash" }); ui.append(fl); setTimeout(() => fl.remove(), 500);
        v.stars += e.stars; v.photos++; hud.show(e.p, v); const off = hud.say("photo-say", c.name, `${who!.name}に${starsText(e.stars)}`, h("img", { src: img, alt: "" })); await st.wait(1.7); off(); break;
      }
      case "over": await this.ending(e.ranking, s);
    }
  }
  private burst(at: THREE.Vector3) {
    const n = 90, m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.08), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n), up = at.clone().normalize(), o = new THREE.Object3D(), P = Array.from({ length: n }, () => ({ v: new THREE.Vector3().randomDirection().multiplyScalar(1.6).addScaledVector(up, 2.6 + Math.random() * 1.6), r: Math.random() * 9 })), col = ["#ff3d6e", "#ffc21a", "#2a86ff", "#19b86b", "#ffffff"]; P.forEach((_, i) => m.setColorAt(i, new THREE.Color(col[i % 5]))); m.frustumCulled = false; this.stage.scene.add(m);
    void this.stage.tween(2.2, (t) => { const x = t * 2.2; P.forEach((p, i) => { o.position.copy(at).addScaledVector(p.v, x * 0.85).addScaledVector(up, -1.7 * x * x); o.rotation.set(p.r + x * 6, x * 5, p.r); o.scale.setScalar(Math.min(1, (1 - t) * 4)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; }).then(() => { this.stage.scene.remove(m); m.geometry.dispose(); m.dispose(); });
  }
  private async ending(rank: number[], s: GameState) {
    this.hud.clear(); this.hud.steps(null); this.dice.hide(); this.tokens.active = -1; const w = s.players[rank[0]]; this.stage.speed = 1; this.stage.shot(this.tokens.pos(w.id), 7.5, 0.95); sfx.win(); await this.stage.wait(0.8); this.burst(this.tokens.list[w.id].position); await this.tokens.cheer(w.id); await this.stage.wait(0.4); this.stage.orbit(30);
    const mine = this.album.filter((a) => a.p === w.id).slice(-6);
    ui.replaceChildren(h("div", { class: "modal end", role: "dialog", "aria-modal": "true" }, h("div", { class: "box" }, h("img", { class: "champ", src: this.faces[w.chara], alt: "" }), h("h2", {}, w.kind === "human" && this.session.seats.length === 1 ? "あなたの優勝！" : `${w.name}の優勝！`),
      h("ol", {}, ...rank.map((i, k) => { const p = s.players[i]; return h("li", { style: `--c:${CHARA[p.chara].color}` }, h("b", {}, `${k + 1}位`), h("img", { src: this.faces[p.chara], alt: "" }), h("span", {}, p.name), h("i", {}, icon.star(), String(p.stars)), h("i", {}, icon.coin(), String(p.coins))); })),
      mine.length ? h("div", { class: "album" }, h("p", {}, `${w.name}の旅の写真`), h("div", {}, ...mine.map((a) => h("img", { src: a.img, alt: "" })))) : null, h("button", { class: "big", type: "button", onclick: () => { sfx.tap(); this.exit(); } }, "もう一度あそぶ"))));
  }
}
