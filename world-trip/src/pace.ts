/** How long everything takes, in seconds. One place for the rhythm of the whole game: change it here and nowhere else.
    Every number is a minimum for a player who does not touch anything. Screens that need a decision never close by themselves, so they have no time here. */
export const PACE = {
  /** the first screen of a trip: six stamps, then home */
  mission: 6,
  /** "ROUND 01" with the goal of the round */
  round: 5,
  /** "YOUR TURN" */
  turn: 3,
  /** from one traveler to the next. A computer traveler has no "YOUR TURN", so their name stays longer. */
  next: 2.2, cpu: 3,
  /** the die in the air and on the table, then its number on the whole screen */
  dice: [1.6, 0.3, 0.5, 0.2] as const, number: 2.2,
  /** one space of a walk: a clear step, also on a long way */
  step: [0.8, 0.92] as const,
  /** the end of a walk on the open road, and the arrival in a town */
  land: 2.6, town: 5,
  /** what kind of event it is, before the choices appear */
  event: 4,
  /** the local steps forward */
  talk: 4,
  /** name, rule and prizes of a mini-game, before Play appears */
  mini: 5,
  /** what a person reached in a mini-game */
  score: 3.5,
  /** one page with everything a turn has brought, and more for every line after the first */
  result: 5, line: 1.2,
  /** stamp, hot spot, quest, item, level: one screen each */
  reveal: 5.5,
  /** a signal was found */
  signal: 6,
  /** the standings after a round, and the last payout */
  roundEnd: 6, payout: 5,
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
