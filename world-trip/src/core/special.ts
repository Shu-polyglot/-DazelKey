import { BOARD, toGo } from "./board.ts";
import type { Answer, Event, Outcome } from "./events.ts";
import type { GameState, Player, SpaceKind } from "./types.ts";

/* Special spaces. "wild" = uncertain, you choose whether to try. "extreme" = harsh, but there is always a way out.
   Every number a player sees is taken from here, after caps and pity, so what is shown is what happens. */
export const WILD = ["double", "chest", "box"] as const, EXTREME = ["pickpocket", "swap", "freeze", "bomb"] as const;
export type Special = (typeof WILD)[number] | (typeof EXTREME)[number];
export const SPECIALS: Special[] = [...WILD, ...EXTREME];
export const isSpecial = (k: SpaceKind): k is Special => (SPECIALS as string[]).includes(k);
/** Limits per hit and per traveler and game. After PITY bad results in a row the next try cannot go wrong. */
export const CAP = { hitLoss: 5, gameLoss: 12, hitGain: 15, gameGain: 40, swapSteps: 12, swaps: 2, freezes: 2 }, PITY = 2, SHIELD = 2;
export const STAKE = 5, BOMB_TURNS = 2, BOMB_LOSS = 5, OUT = 2; // OUT = price of the safe way out
export const CHEST: [number, number][] = [[0.6, 4], [0.3, 8], [0.1, 15]];

const one = (label: string, text: string, fx: Outcome["fx"], cost = 0): Answer => ({ label, cost, out: [{ p: 1, text, fx }] });
/** Bad results drop out when pity is due; the rest keep their proportions */
function pity(p: Player, out: Outcome[]): Outcome[] { const ok = out.filter((o) => !o.bad); if (p.ext.bad < PITY || !ok.length || ok.length === out.length) return out; const n = ok.reduce((a, o) => a + o.p, 0); return ok.map((o) => ({ ...o, p: o.p / n })); }
export const lossRoom = (p: Player) => Math.max(0, Math.min(CAP.hitLoss, CAP.gameLoss - p.ext.loss, p.coins));
export const gainRoom = (p: Player) => Math.max(0, Math.min(CAP.hitGain, CAP.gameGain - p.ext.gain));

/** plain = a neutral traveler with enough coins, for the legend */
export function specialEvent(s: GameState, kind: Special): Event {
  const p = s.players[s.turn], up = (n: number) => Math.min(n, gainRoom(p)), down = (n: number) => -Math.min(n, lossRoom(p)), E = (title: string, text: string, ...answers: Answer[]): Event => ({ id: "go", title, text, answers });
  switch (kind) {
    case "double": { const n = Math.min(STAKE, lossRoom(p), gainRoom(p)); return E("Double or Nothing", "Bet up to 5 coins. Win and the bet is doubled.", ...(n ? [{ label: "Place the bet", cost: 0, risk: true as const, out: pity(p, [{ p: 0.5, text: "Doubled!", fx: { c: n } }, { p: 0.5, text: "The bet is gone.", fx: { c: -n }, bad: true }]) }] : []), one("Walk away", "A wise choice.", { c: up(1) })); }
    case "chest": return E("Golden Chest", "There is always something inside.", { label: "Open the chest", cost: 0, risk: true, out: CHEST.map(([q, n], i) => ({ p: q, text: ["A handful of coins!", "A big pile of coins!", "Solid gold!"][i], fx: { c: up(n) } })) }, one("Take the map on the lid", "A useful map.", { d: 1 }));
    case "box": return E("Mystery Box", "It rattles. It could be anything.", { label: "Open the box", cost: 0, risk: true, out: pity(p, [{ p: 0.3, text: "Coins!", fx: { c: up(6) } }, { p: 0.25, text: "Movement cards!", fx: { d: 2 } }, { p: 0.2, text: "A travel ticket!", fx: { pass: true } }, { p: 0.15, text: "It bites! You drop some coins.", fx: { c: down(3) }, bad: true }, { p: 0.1, text: "Sleeping gas!", fx: { z: true }, bad: true }]) }, one("Leave it closed", "Better safe than sorry.", { c: up(1) }));
    case "pickpocket": {
      const q = s.players.filter((x) => x !== p && !x.shield && lossRoom(x) > 0).sort((a, b) => b.coins - a.coins || a.id - b.id)[0], out = one("Walk on", "You keep your hands to yourself.", { c: up(2) }); if (!q) return E("Pickpocket", "Nobody has a pocket worth picking.", out);
      return E("Pickpocket", "The richest traveler without protection is an easy target.", { label: "Pick the pocket of {who}", cost: 0, who: q.id, risk: true, out: pity(p, [{ p: 0.6, text: "Got it! {who} may take revenge.", fx: { steal: Math.min(4, lossRoom(q), gainRoom(p)), at: q.id } }, { p: 0.4, text: "Caught! You pay a fine.", fx: { c: down(2) }, bad: true }]) }, out);
    }
    case "swap": {
      const best = s.players.filter((q) => q !== p && !q.shield && !BOARD[q.pos].place && q.pos !== p.pos && q.from !== null && q.ext.swaps < CAP.swaps).map((q) => ({ q, win: toGo(p.pos, p.stamps) - toGo(q.pos, p.stamps), cost: toGo(p.pos, q.stamps) - toGo(q.pos, q.stamps) })).filter((x) => x.win > 0 && x.cost <= CAP.swapSteps).sort((a, b) => b.win - a.win)[0], out = one("Stay where you are", "You find a card on the ground.", { d: 1 });
      if (!best) return E("Switcheroo", "Nobody can be swapped fairly right now.", out);
      return E("Switcheroo", "Trade places with another traveler. Nobody can lose more than 12 steps.", { label: "Swap with {who}", cost: 0, who: best.q.id, risk: true, out: pity(p, [{ p: 0.6, text: "Swapped! {who} may take revenge.", fx: { swap: best.q.id, steps: best.win } }, { p: 0.4, text: "The trick backfires. You are dizzy.", fx: { z: true }, bad: true }]) }, out);
    }
    case "freeze": return E("Stamp Freeze", "Icy wind! While frozen, a new stamp only arrives at the end of your next turn. It is never lost.", one("Drink hot tea", "Warm again. Nothing is frozen.", {}, OUT), { label: "Walk through the ice", cost: 0, risk: true, out: p.ext.freezes >= CAP.freezes ? [{ p: 1, text: "You are used to the cold.", fx: {} }] : pity(p, [{ p: 0.3, text: "You made it through!", fx: {} }, { p: 0.7, text: "Frozen until the end of your next turn.", fx: { freeze: true }, bad: true }]) });
    case "bomb": { const dud = p.bomb > 0 || CAP.gameLoss <= p.ext.loss || p.ext.bad >= PITY; return E("Time Bomb", "Tick, tick... It goes off at the end of your 2nd turn from now and costs up to 5 coins. Stop on a REST space to get rid of it, or pass it on.", one("Defuse it", "Snip! All safe.", {}, OUT), { label: "Carry it", cost: 0, risk: true, out: [dud ? { p: 1, text: "It was a dud.", fx: {} } : { p: 1, text: "Tick, tick...", fx: { bomb: true }, bad: true }] }); }
  }
}
