import { BOARD, CITIES, DIST, START } from "./board.ts";
import type { Action, GameEvent, GameState, Item, Player, PlayerSetup, Result } from "./types.ts";

export const GOAL_STARS = 3, PLUS = 4, MINUS = 3, HOME = 6, MAX_ITEMS = 3;
export const ITEM_NAME: Record<Item, string> = { double: "ダブルサイコロ", aim: "ねらいサイコロ", jet: "きまぐれジェット" };
export const ITEM_TEXT: Record<Item, string> = { double: "サイコロを2つ振る", aim: "好きな目を選ぶ", jet: "どこかの都市へ飛ぶ" };

/* 乱数も状態の一部。同じ状態に同じ操作をすれば、どの端末でも同じ結果になる */
function rand(s: GameState): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const int = (s: GameState, n: number) => Math.floor(rand(s) * n);
const pick = <T>(s: GameState, a: readonly T[]) => a[int(s, a.length)];

export function createGame(setup: PlayerSetup[], maxRounds: number, seed: number): Result {
  const s: GameState = {
    rng: seed | 0, round: 1, maxRounds, turn: 0, phase: "roll", steps: 0, dest: 0, seq: 0,
    players: setup.map((p, id) => ({ ...p, id, pos: START, coins: 10 + id * 3, stars: 0, photos: [], items: [], goals: 0 })),
  };
  s.dest = newDest(s, START);
  return { state: s, events: [{ t: "round", round: 1, left: maxRounds }, { t: "turn", p: 0 }] };
}
function newDest(s: GameState, from: number): number {
  const far = CITIES.filter((c) => c !== s.dest && c !== START && DIST[from][c] >= 6 && DIST[from][c] <= 18);
  return pick(s, far.length ? far : CITIES.filter((c) => c !== from));
}
export function ranking(s: GameState): number[] {
  return s.players.map((p) => p.id).sort((a, b) => { const A = s.players[a], B = s.players[b]; return B.stars - A.stars || B.coins - A.coins || B.photos.length - A.photos.length || a - b; });
}

/** できる操作かどうか。オンラインではサーバーがここで不正な操作をはじく */
export function isLegal(s: GameState, by: number, a: Action): boolean {
  if (s.phase === "over" || by !== s.turn) return false;
  const p = s.players[by];
  if (a.type === "roll") {
    if (s.phase !== "roll" || (a.item && !p.items.includes(a.item))) return false;
    return a.item !== "aim" || (Number.isInteger(a.value) && a.value >= 1 && a.value <= 6);
  }
  if (a.type === "branch") return s.phase === "branch" && BOARD[p.pos].next.includes(a.to);
  if (a.type === "buy") return s.phase === "buy" && typeof a.yes === "boolean";
  return false;
}

/** 状態 + 操作 → 次の状態 + 起きたこと。元の状態は書き換えない */
export function reduce(prev: GameState, by: number, a: Action): Result {
  if (!isLegal(prev, by, a)) throw new Error("illegal action: " + JSON.stringify(a));
  const s: GameState = structuredClone(prev), ev: GameEvent[] = [], p = s.players[by]; s.seq++;
  if (a.type === "roll") {
    if (a.item) { p.items.splice(p.items.indexOf(a.item), 1); ev.push({ t: "use", p: by, item: a.item }); }
    if (a.item === "jet") { fly(s, p, ev); return { state: s, events: ev }; }
    const values = a.item === "aim" ? [a.value] : a.item === "double" ? [1 + int(s, 6), 1 + int(s, 6)] : [1 + int(s, 6)];
    ev.push({ t: "dice", p: by, values }); s.steps = values.reduce((x, y) => x + y, 0); walk(s, p, ev);
  } else if (a.type === "branch") { step(s, p, a.to, ev); walk(s, p, ev); }
  else {
    const c = BOARD[p.pos].city!;
    if (a.yes) { gain(p, -c.cost, ev); p.stars += c.stars; p.photos.push(p.pos); ev.push({ t: "photo", p: by, at: p.pos, stars: c.stars }); }
    endTurn(s, ev);
  }
  return { state: s, events: ev };
}

function gain(p: Player, d: number, ev: GameEvent[]) { const delta = Math.max(-p.coins, d); if (delta) { p.coins += delta; ev.push({ t: "coins", p: p.id, delta }); } }
function step(s: GameState, p: Player, to: number, ev: GameEvent[]) {
  const from = p.pos; p.pos = to; s.steps--; ev.push({ t: "step", p: p.id, from, to, left: s.steps });
  if (to === START) { p.coins += HOME; ev.push({ t: "home", p: p.id, coins: HOME }); }
  reach(s, p, ev);
}
/* 目的地は、通りすぎるだけでも到着になる */
function reach(s: GameState, p: Player, ev: GameEvent[]) {
  if (p.pos !== s.dest) return;
  p.stars += GOAL_STARS; p.goals++; const at = s.dest; s.dest = newDest(s, at); ev.push({ t: "goal", p: p.id, at, next: s.dest, stars: GOAL_STARS });
}
function walk(s: GameState, p: Player, ev: GameEvent[], event = true) {
  while (s.steps > 0) {
    const n = BOARD[p.pos].next;
    if (n.length > 1) { s.phase = "branch"; return; }
    step(s, p, n[0], ev);
  }
  land(s, p, ev, event);
}
function canBuy(p: Player) { const c = BOARD[p.pos].city; return !!c && !p.photos.includes(p.pos) && p.coins >= c.cost; }
function land(s: GameState, p: Player, ev: GameEvent[], event: boolean) {
  const sp = BOARD[p.pos], last = s.maxRounds - s.round < 2 ? 2 : 1;
  if (sp.kind === "city") {
    if (canBuy(p)) { s.phase = "buy"; return; }
    if (p.photos.includes(p.pos)) gain(p, 3, ev);
  } else if (sp.kind === "plus") gain(p, PLUS * last, ev);
  else if (sp.kind === "minus") gain(p, -MINUS * last, ev);
  else if (sp.kind === "gift") give(s, p, ev);
  else if (event && card(s, p, ev)) return;
  endTurn(s, ev);
}
function give(s: GameState, p: Player, ev: GameEvent[]) {
  if (p.items.length >= MAX_ITEMS) return gain(p, 5, ev);
  const item = pick(s, ["double", "double", "aim", "aim", "jet"] as const); p.items.push(item); ev.push({ t: "item", p: p.id, item });
}
function fly(s: GameState, p: Player, ev: GameEvent[]) {
  p.pos = pick(s, CITIES.filter((c) => c !== p.pos)); s.steps = 0; ev.push({ t: "warp", p: p.id, to: p.pos }); reach(s, p, ev); land(s, p, ev, false);
}
/** イベント。戻り値 true ＝ 手番の続きをこの中で処理した */
function card(s: GameState, p: Player, ev: GameEvent[]): boolean {
  const say = (title: string, text: string, good: boolean) => ev.push({ t: "card", p: p.id, title, text, good });
  const others = s.players.filter((x) => x !== p);
  switch (int(s, 10)) {
    case 0: say("追い風", "風にのって、あと3マス進む！", true); s.steps = 3; walk(s, p, ev, false); return true;
    case 1: say("臨時便", "空席が出た！ どこかの都市へひとっ飛び。", true); fly(s, p, ev); return true;
    case 2: say("世界のお祭り", "みんなでお祝い！ 全員が4コインもらう。", true); s.players.forEach((x) => gain(x, 4, ev)); break;
    case 3: say("写真コンテスト", "集めた写真1枚につき、3コインもらう。", true); gain(p, 3 + p.photos.length * 3, ev); break;
    case 4: say("みんなにおみやげ", "ほかの全員に2コインずつ渡す。", false); for (const x of others) { const d = Math.min(2, p.coins); gain(p, -d, ev); gain(x, d, ev); } break;
    case 5: say("荷物が行方不明", "手続きに5コインかかった。", false); gain(p, -5, ev); break;
    case 6: { const x = pick(s, others); say("ガイドブックを取り違えた", `${x.name}と場所を入れかえる！`, true); const a = p.pos; p.pos = x.pos; x.pos = a; ev.push({ t: "warp", p: p.id, to: p.pos }, { t: "warp", p: x.id, to: x.pos }); break; }
    case 7: say("旅の福袋", "アイテムをもらった！", true); give(s, p, ev); break;
    case 8: { const x = s.players[ranking(s).at(-1)!]; say("応援メッセージ", `最下位の${x.name}に、8コインのエール！`, x === p); gain(x, 8, ev); break; }
    default: say("値切り上手", "市場での買い物が大成功。6コイン得をした！", true); gain(p, 6, ev);
  }
  return false;
}
function endTurn(s: GameState, ev: GameEvent[]) {
  s.steps = 0; s.turn++;
  if (s.turn >= s.players.length) {
    s.turn = 0; s.round++;
    if (s.round > s.maxRounds) { s.round = s.maxRounds; s.phase = "over"; ev.push({ t: "over", ranking: ranking(s) }); return; }
    ev.push({ t: "round", round: s.round, left: s.maxRounds - s.round + 1 });
  }
  s.phase = "roll"; ev.push({ t: "turn", p: s.turn });
}
