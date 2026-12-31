/** How long everything stays on screen, in seconds. One place for the rhythm of the whole game: change it here and nowhere else.
    Screens that need a decision never close by themselves, so they have no time here. */
export const PACE = {
  /** "ROUND 01" with the goal of the round */
  round: 1.8,
  /** "YOUR TURN". The buttons can be used at once; this is only how long the words stay. */
  turn: 1.2,
  /** a whole roll, and a whole walk */
  roll: 1.2, walk: [1, 2] as const, /** one space, however long the walk is: never faster than the eye */ step: [0.3, 0.55] as const,
  /** what kind of event it is, before the choices appear */
  event: 1.5,
  /** name and rule of a mini-game, before Play can be pressed by accident */
  mini: 2.5,
  /** one panel with everything a turn has brought */
  result: 2,
  /** from one traveler to the next */
  next: 0.6,
  /** the standings after a round */
  roundEnd: 2.5,
  /** the short words between two scenes: quest, level, mini-game */
  word: 1.3,
};
/** Seconds for each space of a walk */
export const stepTime = (spaces: number) => Math.min(PACE.step[1], Math.max(PACE.step[0], PACE.walk[1] / Math.max(1, spaces)));
