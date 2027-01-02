import type { Card, Vehicle } from "../core/types.ts";
import { isGold, isVehicle, VEHICLE } from "../core/vehicles.ts";
import { t } from "../i18n.ts";
import { MODE, type Glyph } from "../view/look.ts";
import { h } from "./dom.ts";

export const CARD_ICON: Record<Vehicle, Glyph> = { train: "train", taxi: "taxi", heli: "heli", plane: "plane", balloon: "balloon", coach: "coach" };
/** What a vehicle card does, in a few letters */
export const REACH: Record<Vehicle, string> = { train: "4–6", taxi: "1–3", heli: "8", plane: "FLY", balloon: "3–8", coach: "HOT" };
export const cardName = (c: Card) => (isVehicle(c) ? t(VEHICLE[c].name) : t("Card {n}", { n: c }));
export const cardStyle = (c: Card) => (isVehicle(c) ? `--v:${MODE[VEHICLE[c].mode].color}` : undefined);
/** a small seal for the golden ticket */
export const rare = (c: Card) => (isGold(c) ? h("small", { class: "rare" }, t("Ultra rare")) : null);
/** The pictures of the cards are made once from models, see view/studio.ts */
export const cardFace = (c: Card | null) => `background-image:var(--c-${c ?? "back"})`;
export const cardPic = (c: Card, cls = "") => h("span", { class: `card k3 ${isVehicle(c) ? "veh" : "n"}${isGold(c) ? " gold" : ""} ${cls}`, style: cardFace(c), role: "img", "aria-label": cardName(c) });
export const cardBack = (cls = "") => h("span", { class: `card k3 back ${cls}`, style: cardFace(null) });
