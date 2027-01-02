import type { Look } from "../characters.ts";
import { match } from "../platform/play.ts";
import type { Stage } from "../view/stage.ts";

/* The player of every mini-game in core/mini.ts. Each gets the whole field and says how everybody did. */
/** Somebody who takes part */
export interface Rival { name: string; face: string; color: string; chara: number; look?: Look; human: boolean }
export type Play = (root: HTMLElement, stage: Stage, field: Rival[], me: number, seed: number) => Promise<number[]>;
export const PLAY: Record<string, Play> = { platform_survival: match };
