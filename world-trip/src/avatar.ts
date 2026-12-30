import { GEAR, levelOf, type Local } from "./core/rpg.ts";

/* The look of a traveler as plain numbers. The 3D figure on the board and every portrait are built from it, so they always match.
   Everything is picked from the lists below; there is no photo and no free color. */
export const SKIN = ["#fbe0cc", "#f3c9a5", "#e6b088", "#d09468", "#b0744a", "#8a5538", "#6b402a", "#4c2d20"];
export const HAIR = ["#1f1a22", "#2f1c18", "#5a3a22", "#9c6b38", "#b5522b", "#dcb765", "#75655c", "#d3cec8", "#a83346", "#d880a6", "#3b64b4", "#6d4ab2"];
export const IRIS = ["#33211c", "#6b4423", "#2f6fb5", "#2e8a5a", "#6f7684", "#7b4fc9"];
/** Main color and its darker trim. The first four are the colors of the four travelers. */
export const CLOTH: [string, string][] = [["#ff6b57", "#d8432f"], ["#14b3a4", "#0b8277"], ["#8a5cf0", "#6238c4"], ["#ffc72e", "#d99500"], ["#2f7fe0", "#1c559c"], ["#3f9d4f", "#276a34"], ["#f07ab0", "#b84a80"], ["#38405f", "#1f2540"], ["#f4f1ea", "#b9b2a4"], ["#8a5a3c", "#5f3b26"]];
export const BODIES = [{ name: "Slim" }, { name: "Medium" }, { name: "Strong" }];
export const FACES = [{ name: "Oval" }, { name: "Round" }, { name: "Long" }, { name: "Wide" }, { name: "Square" }, { name: "Pointed" }];
export const HAIRS = [{ name: "Curly" }, { name: "Quiff" }, { name: "Ponytail" }, { name: "Sun hat" }, { name: "Short" }, { name: "Bob" }, { name: "Long hair" }, { name: "Spiky" }, { name: "Two buns" }, { name: "Cap" }, { name: "Shaved" }];
export const EYES = [{ name: "Natural" }, { name: "Big eyes" }, { name: "Smiling eyes" }, { name: "Sleepy eyes" }, { name: "Lashes" }, { name: "Sharp eyes" }];
export const BROWS = [{ name: "Soft" }, { name: "Straight" }, { name: "Thick" }, { name: "Thin arch" }];
export const MOUTHS = [{ name: "Smile" }, { name: "Laugh" }, { name: "Calm" }, { name: "Surprised" }, { name: "Smirk" }, { name: "Tongue out" }];
export const EXTRAS = [{ name: "Nothing" }, { name: "Glasses" }, { name: "Beard" }, { name: "Both" }];
export const OUTFITS = [{ name: "Dress" }, { name: "Dungarees" }, { name: "Poncho" }, { name: "Jacket" }, { name: "T-shirt" }, { name: "Hoodie" }];

/** How many choices each part has. The order is also the order in the editor. */
const SIZE = { body: BODIES.length, face: FACES.length, skin: SKIN.length, extra: EXTRAS.length, hair: HAIRS.length, hairColor: HAIR.length, eyes: EYES.length, eyeColor: IRIS.length, brows: BROWS.length, mouth: MOUTHS.length, outfit: OUTFITS.length, outfitColor: CLOTH.length, wear: GEAR.length };
export type Part = keyof typeof SIZE;
/** eye, brow, mouth: how far the left and right side differ, as a share of the width of the face. seed: gives everybody their own rhythm of breathing and blinking. */
export interface Quirk { eye: number; brow: number; mouth: number; seed: number }
export type Look = Record<Part, number> & { quirk: Quirk };
export const PARTS = Object.keys(SIZE) as Part[];
export const ASYM: [number, number] = [0.005, 0.03];
export function quirk(seed: number): Quirk { let n = (seed | 0) || 1; const r = () => (n = (n * 48271) % 2147483647) / 2147483647, a = () => { const v = ASYM[0] + r() * (0.02 - ASYM[0]); return Math.round((r() < 0.5 ? -v : v) * 1e4) / 1e4; }; r(); return { eye: a(), brow: a(), mouth: a(), seed: Math.abs(seed | 0) }; }
const L = (seed: number, ...v: number[]): Look => ({ ...(Object.fromEntries(PARTS.map((k, i) => [k, v[i] ?? 0])) as Record<Part, number>), quirk: quirk(seed) });
/** Rosa, Finn, Nia and Otto */
export const PRESETS: Look[] = [L(11, 1, 0, 5, 0, 0, 1, 0, 0, 0, 0, 0, 0), L(23, 0, 2, 1, 1, 1, 4, 0, 1, 1, 0, 1, 1), L(37, 0, 0, 3, 0, 2, 0, 4, 0, 3, 0, 2, 2), L(53, 2, 1, 2, 2, 3, 6, 0, 0, 2, 0, 3, 3)];

/* ---- saved form. Grouped, with a version number, so later versions can still read it. ---- */
export const SCHEMA = 2;
export interface AvatarConfig { schemaVersion: number; body: { type: number }; face: { shape: number; skin: number; eyes: number; eyeColor: number; brows: number; mouth: number; extra: number }; hair: { style: number; color: number }; outfit: { set: number; color: number }; appearance: { wear: number }; asymmetry: { eye: number; brow: number; mouth: number }; animation: { seed: number } }
export const toConfig = (l: Look): AvatarConfig => ({ schemaVersion: SCHEMA, body: { type: l.body }, face: { shape: l.face, skin: l.skin, eyes: l.eyes, eyeColor: l.eyeColor, brows: l.brows, mouth: l.mouth, extra: l.extra }, hair: { style: l.hair, color: l.hairColor }, outfit: { set: l.outfit, color: l.outfitColor }, appearance: { wear: l.wear }, asymmetry: { eye: l.quirk.eye, brow: l.quirk.brow, mouth: l.quirk.mouth }, animation: { seed: l.quirk.seed } });
/** Reads any version. Version 1 was one flat list without body, brows and accessory. Values outside the lists fall back to `base`; something that is no avatar at all gives nothing. */
export function fromConfig(x: unknown, base: Look = PRESETS[0]): Look | undefined {
  if (!x || typeof x !== "object" || Array.isArray(x)) return undefined; const o = x as Record<string, any>, g = (k: string): Record<string, unknown> => (o[k] && typeof o[k] === "object" ? o[k] : {});
  const flat: Record<string, unknown> = o.schemaVersion === undefined ? o : typeof o.schemaVersion === "number" && o.schemaVersion >= 2 ? { body: g("body").type, face: g("face").shape, skin: g("face").skin, eyes: g("face").eyes, eyeColor: g("face").eyeColor, brows: g("face").brows, mouth: g("face").mouth, extra: g("face").extra, hair: g("hair").style, hairColor: g("hair").color, outfit: g("outfit").set, outfitColor: g("outfit").color, wear: g("appearance").wear } : {};
  const fits = (k: Part) => Number.isInteger(flat[k]) && (flat[k] as number) >= 0 && (flat[k] as number) < SIZE[k]; if (!PARTS.some(fits)) return undefined;
  const seed = Number.isInteger(g("animation").seed) ? Math.abs(g("animation").seed as number) % 2147483647 : base.quirk.seed, q = quirk(seed), a = g("asymmetry"), asym = (v: unknown, or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(-ASYM[1], Math.min(ASYM[1], v)) : or);
  return { ...(Object.fromEntries(PARTS.map((k) => [k, fits(k) ? flat[k] : base[k]])) as Record<Part, number>), quirk: { eye: asym(a.eye, q.eye), brow: asym(a.brow, q.brow), mouth: asym(a.mouth, q.mouth), seed } };
}
export const sameLook = (a: Look, b: Look) => PARTS.every((k) => a[k] === b[k]);
export const lookKey = (l: Look) => PARTS.map((k) => l[k]).join("-") + "/" + l.quirk.seed;
/** Accessories have to be earned; nobody wears one above their level */
export const wearable = (l: Look, xp: number): Look => (GEAR[l.wear].level <= levelOf(xp) ? l : { ...l, wear: 0 });
export function randomLook(rnd: () => number = Math.random, level = 1): Look { const l = {} as Look; for (const k of PARTS) l[k] = Math.floor(rnd() * SIZE[k]); if (rnd() < 0.55) l.extra = 0; if (GEAR[l.wear].level > level) l.wear = 0; l.quirk = quirk(1 + Math.floor(rnd() * 1e9)); return l; }

/** What a local looks like, from the short list of numbers in core/rpg.ts */
const ORDER: Part[] = ["body", "face", "skin", "hair", "hairColor", "eyes", "eyeColor", "brows", "mouth", "extra", "outfit", "outfitColor"];
export const localLook = (l: Local): Look => fromConfig({ ...Object.fromEntries(ORDER.map((k, i) => [k, l.look[i]])), wear: 0 }, PRESETS[0])!;
