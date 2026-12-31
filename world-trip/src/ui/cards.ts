import type { Card, Vehicle } from "../core/types.ts";
import { isVehicle, VEHICLE } from "../core/vehicles.ts";
import { t } from "../i18n.ts";
import { MODE, type Glyph } from "../view/look.ts";
import { h, ic, type Child } from "./dom.ts";

export const CARD_ICON: Record<Vehicle, Glyph> = { train: "train", taxi: "taxi", heli: "heli", plane: "plane", balloon: "balloon", coach: "coach" };
/** What a vehicle card does, in a few letters */
export const REACH: Record<Vehicle, string> = { train: "4–6", taxi: "1–3", heli: "8", plane: "✈", balloon: "3–8", coach: "★" };
export const cardName = (c: Card) => (isVehicle(c) ? t(VEHICLE[c].name) : t("Card {n}", { n: c }));
export const cardStyle = (c: Card) => (isVehicle(c) ? `--v:${MODE[VEHICLE[c].mode].color}` : undefined);
export const vehicleFace = (c: Vehicle): Child[] => [ic(CARD_ICON[c]), h("small", {}, REACH[c])];
export const cardPic = (c: Card, cls = "") => h("span", { class: `card ${isVehicle(c) ? "veh" : "n"} ${cls}`, style: cardStyle(c) }, ...(isVehicle(c) ? vehicleFace(c) : [h("b", {}, String(c))]));
export const cardBack = (cls = "") => h("span", { class: `card back ${cls}` }, h("i", {}, ic("walk")));
