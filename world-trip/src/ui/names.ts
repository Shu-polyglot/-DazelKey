import { BOARD, START, place } from "../core/board.ts";
import type { PlayerSetup } from "../core/types.ts";
import { t } from "../i18n.ts";
import { wearable } from "../avatar.ts";
import { hero, profile } from "../store.ts";
import { CHARA } from "../view/travelers.ts";

/** Seat numbers are the same as player ids. People may have a name and their own look; the computer never does. */
export type Who = PlayerSetup & { id: number };
/** The screen talks to this person as "you" */
export const isYou = (p: PlayerSetup) => !!p.you && !p.name;
export const nameOf = (p: PlayerSetup) => p.name || (p.you ? t("You") : t(CHARA[p.chara].name));
/** The saved look of a seat, without anything the level does not allow */
export const worn = (seat: number) => { const l = profile(seat).look; return l && wearable(l, hero(seat).xp); };
export const lookOf = (p: Who) => (p.kind === "human" ? worn(p.id) : undefined);
export const turnOf = (p: PlayerSetup) => (isYou(p) ? t("Your turn") : t("{n}'s turn", { n: nameOf(p) }));
export const placeName = (k: string | number) => t(k === "start" || k === START ? "START" : typeof k === "number" ? BOARD[k].place!.name : place(k).name);
