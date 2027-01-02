import type { Action, GameState, Result } from "../core/types.ts";
import type { AnyDrive } from "../mini/index.ts";

/* The only way between the screen and the game. The screen does not know who calculates, and where:
   LocalSession = this device, with its computer travelers. RemoteSession = the room on the server; every person has a screen of their own. */
export interface Session {
  readonly state: GameState;
  /** seats that are played on this device */
  readonly seats: readonly number[];
  onResult: (r: Result) => void;
  start(): void;
  /** a choice of a person */
  send(by: number, a: Action): void;
  /** the screen has shown everything up to this move. Here the computer travelers make their next move */
  ready(seq?: number): void;
  /** only when people play together over the net */
  readonly net?: Together;
}
export interface Together {
  /** The next mini-game match, or null if this one is over already */
  match(): Promise<{ drive: AnyDrive; me: number } | null>;
  react(e: string): void;
  /** too far behind: show the trip as it is now */
  resync(): void;
  /** back to the room after the end; away from the trip, the computer goes on */
  home(): void; leave(): void;
  /** what the screen wants to know */
  on: { set?: (ready: number[]) => void; react?: (p: number, e: string) => void; away?: (seats: boolean[]) => void; weak?: (on: boolean) => void };
}
