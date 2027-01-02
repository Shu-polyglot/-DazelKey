import { BOARD, place } from "../core/board.ts";
import type { PlayerSetup } from "../core/types.ts";
import { character, plain, PRESETS, SPARES, type Look } from "../characters.ts";
import { t } from "../i18n.ts";
import { profile } from "../store.ts";

/** Seat numbers are the same as player ids. People may have a name and a character of their own. */
export type Who = PlayerSetup & { id: number };
/** The screen talks to this person as "you" */
export const isYou = (p: PlayerSetup) => !!p.you && !p.name;
export const nameOf = (p: PlayerSetup) => p.name || (p.you ? t("You") : t(character((p.look as Look | undefined) ?? cpuLook((p as Partial<Who>).id ?? 0, p.chara) ?? PRESETS[p.chara]).name));
export const worn = (seat: number) => profile(seat).look;
export const lookOf = (p: Who): Look | undefined => p.look ?? (p.kind === "human" ? worn(p.id) : cpuLook(p.id, p.chara));
/** The computer on a seat: its own character, unless somebody before it wears the same */
export const cpuLook = (seat: number, chara: number) => (Array.from({ length: seat }, (_, i) => plain(worn(i) ?? "")).includes(PRESETS[chara]) ? SPARES[chara] : undefined);
export const turnOf = (p: PlayerSetup) => (isYou(p) ? t("Your turn") : t("{n}'s turn", { n: nameOf(p) }));
export const placeName = (k: string | number) => t(typeof k === "number" ? BOARD[k].place!.name : place(k).name);
