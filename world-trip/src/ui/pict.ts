import type { SurpriseId } from "../core/surprise.ts";
import type { Card, Vehicle } from "../core/types.ts";
import { isVehicle, VEHICLE } from "../core/vehicles.ts";
import { nth, pct, t } from "../i18n.ts";
import type { Glyph } from "../view/look.ts";
import { h, ic, icon, type Child } from "./dom.ts";
import { prop } from "./prop.ts";

/* Sentences as pictures: icons, numbers and arrows in a row. The whole sentence stays as the name for screen readers.
   "@camera" = a flat icon, "#coin" = a little model, ">" = leads to, anything else = a number. */
export type Tok = string | number | Node | null | false;
const one = (x: Tok): Child => { if (x === null || x === false || typeof x === "object") return x as Child; const s = String(x); if (s === ">") return h("i", { class: "to" }, icon.arrow(90)); if (s[0] === "@") return ic(s.slice(1) as Glyph); if (s[0] === "#") return prop(s.slice(1)); return h("b", { class: s[0] === "+" ? "up" : s[0] === "−" ? "down" : undefined }, s); };
export const pict = (label: string, ...tok: Tok[]) => h("span", { class: "pict", role: "img", "aria-label": label }, ...tok.map(one));
/** A place on the steps, as a medal */
export const medal = (n: number) => h("b", { class: `medal m${Math.min(4, n)}` }, String(n));
export const prizeRow = (pay: readonly number[]) => h("p", { class: "fx prizes" }, ...pay.map((n, i) => pict(`${nth(i + 1)} +${n}`, medal(i + 1), "@coin", "+" + n)));
/** What a vehicle card does. Drawn by lot = a die with the range and the chance of every number */
const DOES: Record<Vehicle, Tok[]> = { train: ["@die", "4–6", "@walk"], balloon: ["@die", "3–8", "@walk"], taxi: ["1·2·3", "@walk"], heli: ["8", "@walk"], plane: [">", "@plane"], coach: [">", "@hot"] };
export const does = (c: Card) => { if (!isVehicle(c)) return pict(t("Face-down card: 1, 2 or 3 steps"), "@die", "1–3", "@walk"); const V = VEHICLE[c], l = V.lot; return pict(`${t(V.name)}. ${t(V.note)}`, ...DOES[c], l ? h("small", {}, pct(1 / (l[1] - l[0] + 1))) : null); };
/** What a surprise does; n = coins per traveler */
const FX: Record<SurpriseId, (n: string | number) => Tok[]> = {
  wallet: () => ["@coin", "+5"], show: () => ["@coin", "+8"], parade: () => ["@all", "@coin", "+3"], treat: (n) => ["@all", "@coin", n, ">", "@person"], round: (n) => ["@person", "@coin", n, ">", "@all"], rain: () => ["@coin", "−3"], repair: () => ["@coin", "−5"], parcel: () => ["@card", "+1"], ticket: () => ["@camera", "0", "@coin"],
  swap: () => ["@person", "@swap", "@person"], wind: () => ["@plane", "?"], shortcut: () => ["@walk", "+3"], shoes: () => ["@card", ">", "3"], blister: () => ["@card", ">", "1"], rumour: () => ["@hot", ">", "?"],
};
export const effect = (id: SurpriseId, label: string, n: string | number) => pict(label, ...FX[id](n));
