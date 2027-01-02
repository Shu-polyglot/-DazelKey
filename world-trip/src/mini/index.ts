import type { Look } from "../characters.ts";
import type { Drive } from "../platform/drive.ts";
import { match, show } from "../platform/play.ts";
import type { TossDrive } from "../potato/drive.ts";
import { match as toss, show as showToss } from "../potato/play.ts";
import type { Stage } from "../view/stage.ts";

/* The player of every mini-game in core/mini.ts. Each gets the whole field and says how everybody did. */
/** Somebody who takes part */
export interface Rival { name: string; face: string; color: string; chara: number; look?: Look; human: boolean }
export type Play = (root: HTMLElement, stage: Stage, field: Rival[], me: number, seed: number) => Promise<number[]>;
export const PLAY: Record<string, Play> = { platform_survival: match, hot_potato: toss };
/** A match that the room moves on: whichever game it is */
export type AnyDrive = Drive | TossDrive;
export const live = (root: HTMLElement, stage: Stage, field: Rival[], me: number, d: AnyDrive) => ("holder" in d.m ? showToss(root, stage, field, me, d as TossDrive) : show(root, stage, field, me, d as Drive));
