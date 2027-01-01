import type { Local } from "./core/locals.ts";

/* The look of a traveler as plain numbers. The 3D figure on the board and every portrait are built from it, so they always match.
   Everything is picked from the lists below, and a person can paint on it (view/brush.ts). There is no photo. */
export const SKIN = ["#fbe0cc", "#f3c9a5", "#e6b088", "#d09468", "#b0744a", "#8a5538", "#6b402a", "#4c2d20"];
export const HAIR = ["#1f1a22", "#2f1c18", "#5a3a22", "#9c6b38", "#b5522b", "#dcb765", "#75655c", "#d3cec8", "#a83346", "#d880a6", "#3b64b4", "#6d4ab2"];
export const IRIS = ["#33211c", "#6b4423", "#2f6fb5", "#2e8a5a", "#6f7684", "#7b4fc9"];
/** Main color and its darker trim. The first four are the colors of the four travelers. */
export const CLOTH: [string, string][] = [["#c9604f", "#93402f"], ["#4f9c98", "#2f6966"], ["#8674a6", "#5b4b7a"], ["#e5a34d", "#a86d1c"], ["#477f98", "#2b5264"], ["#5e8f5a", "#3c613a"], ["#d98a98", "#a35766"], ["#3b4a56", "#222d35"], ["#f0e4cc", "#b8a98a"], ["#8b6248", "#5d3f2c"]];
export const BODIES = [{ name: "Slim" }, { name: "Medium" }, { name: "Strong" }];
export const FACES = [{ name: "Oval" }, { name: "Round" }, { name: "Long" }, { name: "Wide" }, { name: "Square" }, { name: "Pointed" }];
export const HAIRS = [{ name: "Curly" }, { name: "Quiff" }, { name: "Ponytail" }, { name: "Sun hat" }, { name: "Short" }, { name: "Bob" }, { name: "Long hair" }, { name: "Spiky" }, { name: "Two buns" }, { name: "Cap" }, { name: "Shaved" }];
export const EYES = [{ name: "Natural" }, { name: "Big eyes" }, { name: "Smiling eyes" }, { name: "Sleepy eyes" }, { name: "Lashes" }, { name: "Sharp eyes" }];
export const BROWS = [{ name: "Soft" }, { name: "Straight" }, { name: "Thick" }, { name: "Thin arch" }];
export const MOUTHS = [{ name: "Smile" }, { name: "Laugh" }, { name: "Calm" }, { name: "Surprised" }, { name: "Smirk" }, { name: "Tongue out" }];
export const EXTRAS = [{ name: "Nothing" }, { name: "Glasses" }, { name: "Beard" }, { name: "Both" }];
export const GEAR = [{ name: "Nothing" }, { name: "Scarf" }, { name: "Camera" }, { name: "Headphones" }, { name: "Expedition pack" }, { name: "Cape" }, { name: "Gold medal" }];
export const OUTFITS = [{ name: "Dress" }, { name: "Dungarees" }, { name: "Poncho" }, { name: "Jacket" }, { name: "T-shirt" }, { name: "Hoodie" }];
/** One suit for the body and one thing for the head: every pair goes together. */
export const SUITS = [{ name: "No costume" }, { name: "Plain suit" }, { name: "Bear" }, { name: "Rabbit" }, { name: "Frog" }, { name: "Dinosaur" }, { name: "Penguin" }, { name: "Astronaut" }];
export const HATS = [{ name: "Nothing" }, { name: "Party hat" }, { name: "Crown" }, { name: "Chef's hat" }, { name: "Top hat" }, { name: "Woolly hat" }, { name: "Flowers" }, { name: "Traffic cone" }, { name: "Bear hood" }, { name: "Rabbit hood" }, { name: "Frog hood" }, { name: "Dinosaur hood" }, { name: "Penguin hood" }, { name: "Space helmet" }];
export const BOTTOMS = [{ name: "Matching" }, { name: "Trousers" }, { name: "Shorts" }];
/** Colors of trousers, shoes, hats and costumes. The first one means: as it was designed. */
export const TINTS = ["", "#f6f2ea", "#2b2f38", "#8b8f98", "#d8443a", "#ef7f2e", "#f4c430", "#8fbf4a", "#3c8d57", "#35a79c", "#4aa3df", "#2f5fb3", "#7b4fc9", "#c65bb0", "#f2a0b5", "#8b6248", "#d9b98a"];
/** Size and place of the features, in five steps around the middle */
export const STEPS = 5, MIDDLE = 2;
export const TUNES = ["eyeSize", "eyeHigh", "eyeGap", "browHigh", "noseSize", "mouthSize", "mouthHigh"] as const;
/** The 40 paints: greys, then four shades of nine hues */
export const PAINTS: string[] = (() => { const hex = (h: number, s: number, l: number) => { const f = (n: number) => { const k = (n + h / 30) % 12, v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(v * 255).toString(16).padStart(2, "0"); }; return "#" + f(0) + f(8) + f(4); }; return ["#ffffff", "#b9bcc2", "#6a6f78", "#1d1f25", ...[[2, 0.78], [26, 0.9], [46, 0.92], [95, 0.5], [150, 0.5], [188, 0.66], [215, 0.7], [268, 0.58], [328, 0.68]].flatMap(([h, s]) => [0.82, 0.62, 0.47, 0.28].map((l) => hex(h, s, l)))]; })();

/** How many choices each part has. The order is also the order in the editor. */
const SIZE = { body: BODIES.length, face: FACES.length, skin: SKIN.length, extra: EXTRAS.length, hair: HAIRS.length, hairColor: HAIR.length, eyes: EYES.length, eyeColor: IRIS.length, brows: BROWS.length, mouth: MOUTHS.length, outfit: OUTFITS.length, outfitColor: CLOTH.length, wear: GEAR.length, suit: SUITS.length, suitColor: TINTS.length, hat: HATS.length, hatColor: TINTS.length, bottom: BOTTOMS.length, bottomColor: TINTS.length, shoeColor: TINTS.length, eyeSize: STEPS, eyeHigh: STEPS, eyeGap: STEPS, browHigh: STEPS, noseSize: STEPS, mouthSize: STEPS, mouthHigh: STEPS };
export type Part = keyof typeof SIZE;
/** eye, brow, mouth: how far the left and right side differ, as a share of the width of the face. seed: gives everybody their own rhythm of breathing and blinking. */
export interface Quirk { eye: number; brow: number; mouth: number; seed: number }
/** paint: what a person painted on it, as text (view/brush.ts). Left out when there is none. */
export type Look = Record<Part, number> & { quirk: Quirk; paint?: string };
export const PARTS = Object.keys(SIZE) as Part[];
export const ASYM: [number, number] = [0.005, 0.03];
export function quirk(seed: number): Quirk { let n = (seed | 0) || 1; const r = () => (n = (n * 48271) % 2147483647) / 2147483647, a = () => { const v = ASYM[0] + r() * (0.02 - ASYM[0]); return Math.round((r() < 0.5 ? -v : v) * 1e4) / 1e4; }; r(); return { eye: a(), brow: a(), mouth: a(), seed: Math.abs(seed | 0) }; }
const L = (seed: number, ...v: number[]): Look => ({ ...(Object.fromEntries(PARTS.map((k, i) => [k, v[i] ?? ((TUNES as readonly string[]).includes(k) ? MIDDLE : 0)])) as Record<Part, number>), quirk: quirk(seed) });
/** Rosa, Finn, Nia and Otto */
export const PRESETS: Look[] = [L(11, 1, 0, 5, 0, 0, 1, 0, 0, 0, 0, 0, 0), L(23, 0, 2, 1, 1, 1, 4, 0, 1, 1, 0, 1, 1), L(37, 0, 0, 3, 0, 2, 0, 4, 0, 3, 0, 2, 2), L(53, 2, 1, 2, 2, 3, 6, 0, 0, 2, 0, 3, 3)];

/* ---- saved form. Grouped, with a version number, so later versions can still read it. ---- */
export const SCHEMA = 3;
/** One dab of paint is six signs. More than this is not kept. */
export const DAB = 6, DABS = 2000;
export const isPaint = (x: unknown): x is string => typeof x === "string" && x.length > 0 && x.length <= DAB * DABS && x.length % DAB === 0 && /^[\w-]+$/.test(x);
export interface AvatarConfig { schemaVersion: number; body: { type: number }; face: { shape: number; skin: number; eyes: number; eyeColor: number; brows: number; mouth: number; extra: number }; hair: { style: number; color: number }; outfit: { set: number; color: number }; appearance: { wear: number }; asymmetry: { eye: number; brow: number; mouth: number }; animation: { seed: number }; costume: { suit: number; suitColor: number; hat: number; hatColor: number; bottom: number; bottomColor: number; shoeColor: number }; tune: Record<(typeof TUNES)[number], number>; paint?: string }
export const toConfig = (l: Look): AvatarConfig => ({ schemaVersion: SCHEMA, body: { type: l.body }, face: { shape: l.face, skin: l.skin, eyes: l.eyes, eyeColor: l.eyeColor, brows: l.brows, mouth: l.mouth, extra: l.extra }, hair: { style: l.hair, color: l.hairColor }, outfit: { set: l.outfit, color: l.outfitColor }, appearance: { wear: l.wear }, asymmetry: { eye: l.quirk.eye, brow: l.quirk.brow, mouth: l.quirk.mouth }, animation: { seed: l.quirk.seed }, costume: { suit: l.suit, suitColor: l.suitColor, hat: l.hat, hatColor: l.hatColor, bottom: l.bottom, bottomColor: l.bottomColor, shoeColor: l.shoeColor }, tune: Object.fromEntries(TUNES.map((k) => [k, l[k]])) as AvatarConfig["tune"], ...(l.paint ? { paint: l.paint } : {}) });
/** Reads any version. Version 1 was one flat list without body, brows and accessory. Values outside the lists fall back to `base`; something that is no avatar at all gives nothing. */
export function fromConfig(x: unknown, base: Look = PRESETS[0]): Look | undefined {
  if (!x || typeof x !== "object" || Array.isArray(x)) return undefined; const o = x as Record<string, any>, g = (k: string): Record<string, unknown> => (o[k] && typeof o[k] === "object" ? o[k] : {});
  const flat: Record<string, unknown> = o.schemaVersion === undefined ? o : typeof o.schemaVersion === "number" && o.schemaVersion >= 2 ? { body: g("body").type, face: g("face").shape, skin: g("face").skin, eyes: g("face").eyes, eyeColor: g("face").eyeColor, brows: g("face").brows, mouth: g("face").mouth, extra: g("face").extra, hair: g("hair").style, hairColor: g("hair").color, outfit: g("outfit").set, outfitColor: g("outfit").color, wear: g("appearance").wear, ...g("costume"), ...g("tune") } : {};
  const fits = (k: Part) => Number.isInteger(flat[k]) && (flat[k] as number) >= 0 && (flat[k] as number) < SIZE[k]; if (!PARTS.some(fits)) return undefined;
  const seed = Number.isInteger(g("animation").seed) ? Math.abs(g("animation").seed as number) % 2147483647 : base.quirk.seed, q = quirk(seed), a = g("asymmetry"), asym = (v: unknown, or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(-ASYM[1], Math.min(ASYM[1], v)) : or);
  return { ...(Object.fromEntries(PARTS.map((k) => [k, fits(k) ? flat[k] : base[k]])) as Record<Part, number>), quirk: { eye: asym(a.eye, q.eye), brow: asym(a.brow, q.brow), mouth: asym(a.mouth, q.mouth), seed }, ...(isPaint(o.paint) ? { paint: o.paint } : {}) };
}
export const sameLook = (a: Look, b: Look) => PARTS.every((k) => a[k] === b[k]) && (a.paint ?? "") === (b.paint ?? "");
const mark = (s: string) => { let n = 5381; for (let i = 0; i < s.length; i++) n = (Math.imul(n, 33) ^ s.charCodeAt(i)) >>> 0; return n.toString(36) + "." + s.length; };
export const lookKey = (l: Look) => PARTS.map((k) => l[k]).join("-") + "/" + l.quirk.seed + (l.paint ? "/" + mark(l.paint) : "");
export function randomLook(rnd: () => number = Math.random): Look { const l = {} as Look; for (const k of PARTS) l[k] = Math.floor(rnd() * SIZE[k]); if (rnd() < 0.55) l.extra = 0; if (rnd() < 0.55) l.suit = 0; if (rnd() < 0.5) l.hat = 0; for (const k of ["suitColor", "hatColor", "bottomColor", "shoeColor"] as const) if (rnd() < 0.5) l[k] = 0; for (const k of TUNES) l[k] = 1 + Math.floor(rnd() * 3); l.quirk = quirk(1 + Math.floor(rnd() * 1e9)); return l; }

/** What a local looks like, from the short list of numbers in core/locals.ts */
const ORDER: Part[] = ["body", "face", "skin", "hair", "hairColor", "eyes", "eyeColor", "brows", "mouth", "extra", "outfit", "outfitColor"];
export const localLook = (l: Local): Look => fromConfig({ ...Object.fromEntries(ORDER.map((k, i) => [k, l.look[i]])), wear: 0 }, PRESETS[0])!;
