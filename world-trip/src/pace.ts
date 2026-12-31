/** How long everything takes, in seconds. One place for the rhythm of the whole game: change it here and nowhere else.
    Every number is a minimum for a player who does not touch anything. Screens that need a decision never close by themselves, so they have no time here. */
export const PACE = {
  /** the first screen of a trip */
  mission: 6,
  /** "ROUND 01" */
  round: 5,
  /** "YOUR TURN", and the same for everybody else */
  turn: 3, cpu: 3,
  /** a computer traveler shows the card it plays; a train or a balloon draws how far it goes */
  card: 1.7, wind: 3,
  /** once round the globe before the first round; the line-up in front of a landmark; coins in the middle of the picture */
  orbit: 5.5, lineup: 1.2, coins: 2,
  /** one space of a walk: a clear step, also on a long way */
  step: [0.8, 0.92] as const,
  /** in front of a shop, and the arrival in a town */
  shop: 2.6, town: 5,
  /** what a surprise is */
  event: 4,
  /** who picked which mini-game; then its name, rule and prizes, before Play appears */
  pick: 3, mini: 5,
  /** one page with everything a turn has brought, and more for every line after the first */
  result: 5, line: 1.2,
  /** a souvenir photo, new hot spots, overtime */
  reveal: 5.5,
  /** the result of the mini-game: coins and turn order */
  roundEnd: 6,
  /** the winner, before the results that stay until they are closed */
  goal: 6,
  /** the curtain itself: closing, opening. With reduced motion it is short, and the still picture gets the time. */
  close: 0.7, open: 0.7, still: 0.15,
  /** however fast the game runs, no screen is shorter than this */
  least: 0.9,
};
/** Seconds for each space of a walk */
export const stepTime = (spaces: number) => PACE.step[spaces > 8 ? 0 : 1];
/** Seconds for the result page of a turn */
export const resultTime = (lines: number) => PACE.result + PACE.line * Math.max(0, lines - 1);

/** When the parts of one screen appear. The first one comes when the curtain is closed, the last one early enough to be read. */
export function plan(sec: number, parts: number, calm = false) {
  const shut = calm ? PACE.still : PACE.close, open = calm ? PACE.still : PACE.open, room = Math.max(0, sec - shut - open), gap = parts > 1 ? Math.min(1.1, (room * 0.62) / (parts - 1)) : 0;
  return { shut, open, gap, rest: Math.max(0, room - gap * Math.max(0, parts - 1)) };
}
