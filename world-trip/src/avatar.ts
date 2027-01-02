import type { Local } from "./core/locals.ts";

/* The look of a traveler as plain numbers. The 3D figure on the board and every portrait are built from it, so they always match.
   Everything is picked from the lists below; there is no photo and no free color. */
export const SKIN = ["#fbe0cc", "#f3c9a5", "#e6b088", "#d09468", "#b0744a", "#8a5538", "#6b402a", "#4c2d20", "#fbd9ca", "#ecbd98", "#c98a5e", "#9c6242", "#8fc4e6", "#9dce8b", "#c4a2e0", "#b9bfc8"];
/** The order in the editor: from light to dark, then the four of a costume party. New ones are added at the end of the list, so saved avatars keep theirs. */
export const SKINS = [8, 0, 1, 9, 2, 3, 10, 4, 11, 5, 6, 7, 12, 13, 14, 15], NATURAL = 12;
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
export const BEARDS = [{ name: "Nothing" }, { name: "Beard" }, { name: "Moustache" }];
export const EYEWEAR = [{ name: "Nothing" }, { name: "Glasses" }, { name: "Square glasses" }, { name: "Sunglasses" }, { name: "Aviators" }, { name: "Round shades" }, { name: "Heart shades" }, { name: "Star shades" }, { name: "Pixel shades" }, { name: "3D glasses" }, { name: "Ski goggles" }, { name: "Eye patch" }];
export const GEAR = [{ name: "Nothing" }, { name: "Scarf" }, { name: "Camera" }, { name: "Headphones" }, { name: "Expedition pack" }, { name: "Cape" }, { name: "Gold medal" }, { name: "Stethoscope" }];
export const OUTFITS = [{ name: "Dress" }, { name: "Dungarees" }, { name: "Poncho" }, { name: "Jacket" }, { name: "T-shirt" }, { name: "Hoodie" }];
/** A costume is worn from head to foot: choosing a suit brings its own hood (dress, below). */
export const SUITS = [{ name: "No costume" }, { name: "Plain suit" }, { name: "Bear" }, { name: "Rabbit" }, { name: "Frog" }, { name: "Dinosaur" }, { name: "Penguin" }, { name: "Astronaut" }, { name: "Cat" }, { name: "Panda" }, { name: "Tiger" }, { name: "Shark" }, { name: "Chick" }, { name: "Unicorn" }, { name: "Robot" }, { name: "Ninja" }, { name: "Skeleton" }, { name: "Pumpkin" }, { name: "Santa" }, { name: "Doctor" }, { name: "Nurse" }, { name: "Chef" }, { name: "Police officer" }, { name: "Firefighter" }, { name: "Pilot" }, { name: "Builder" }, { name: "Farmer" }, { name: "Artist" }, { name: "Musician" }, { name: "Photographer" }, { name: "Detective" }, { name: "Scientist" }, { name: "Office worker" }, { name: "Football player" }, { name: "Flight attendant" }, { name: "Mechanic" }];
export const HATS = [{ name: "Nothing" }, { name: "Party hat" }, { name: "Crown" }, { name: "Chef's hat" }, { name: "Top hat" }, { name: "Woolly hat" }, { name: "Flowers" }, { name: "Traffic cone" }, { name: "Bear hood" }, { name: "Rabbit hood" }, { name: "Frog hood" }, { name: "Dinosaur hood" }, { name: "Penguin hood" }, { name: "Space helmet" }, { name: "Cat hood" }, { name: "Panda hood" }, { name: "Tiger hood" }, { name: "Shark hood" }, { name: "Chick hood" }, { name: "Unicorn hood" }, { name: "Robot helmet" }, { name: "Ninja hood" }, { name: "Skeleton hood" }, { name: "Pumpkin hood" }, { name: "Santa hat" }, { name: "Surgical cap" }, { name: "Police cap" }, { name: "Fire helmet" }, { name: "Pilot cap" }, { name: "Hard hat" }, { name: "Straw hat" }, { name: "Beret" }, { name: "Felt hat" }, { name: "Pillbox hat" }, { name: "Work cap" }];
/** Colors of hats, glasses and costumes. The first one means: as it was designed. */
export const TINTS = ["", "#f6f2ea", "#2b2f38", "#8b8f98", "#d8443a", "#ef7f2e", "#f4c430", "#8fbf4a", "#3c8d57", "#35a79c", "#4aa3df", "#2f5fb3", "#7b4fc9", "#c65bb0", "#f2a0b5", "#8b6248", "#d9b98a"];
/** Size and place of the features, in five steps around the middle */
export const STEPS = 5, MIDDLE = 2;
/** Height and weight have nine steps */
export const FIGURE = ["height", "weight"] as const, SPAN = 9, HALF = 4;
export const TUNES = ["eyeSize", "eyeHigh", "eyeGap", "browHigh", "noseSize", "mouthSize", "mouthHigh"] as const;

/** How many choices each part has. The order is also the order in the editor. */
const SIZE = { body: BODIES.length, face: FACES.length, skin: SKIN.length, beard: BEARDS.length, hair: HAIRS.length, hairColor: HAIR.length, eyes: EYES.length, eyeColor: IRIS.length, brows: BROWS.length, mouth: MOUTHS.length, outfit: OUTFITS.length, outfitColor: CLOTH.length, wear: GEAR.length, eyewear: EYEWEAR.length, eyewearColor: TINTS.length, suit: SUITS.length, suitColor: TINTS.length, hat: HATS.length, hatColor: TINTS.length, eyeSize: STEPS, eyeHigh: STEPS, eyeGap: STEPS, browHigh: STEPS, noseSize: STEPS, mouthSize: STEPS, mouthHigh: STEPS, height: SPAN, weight: SPAN };
export const choices = (k: Part) => SIZE[k];
export type Part = keyof typeof SIZE;
/** eye, brow, mouth: how far the left and right side differ, as a share of the width of the face. seed: gives everybody their own rhythm of breathing and blinking. */
export interface Quirk { eye: number; brow: number; mouth: number; seed: number }
export type Look = Record<Part, number> & { quirk: Quirk };
export const PARTS = Object.keys(SIZE) as Part[];
export const ASYM: [number, number] = [0.005, 0.03];
export function quirk(seed: number): Quirk { let n = (seed | 0) || 1; const r = () => (n = (n * 48271) % 2147483647) / 2147483647, a = () => { const v = ASYM[0] + r() * (0.02 - ASYM[0]); return Math.round((r() < 0.5 ? -v : v) * 1e4) / 1e4; }; r(); return { eye: a(), brow: a(), mouth: a(), seed: Math.abs(seed | 0) }; }
const L = (seed: number, ...v: number[]): Look => ({ ...(Object.fromEntries(PARTS.map((k, i) => [k, v[i] ?? ((TUNES as readonly string[]).includes(k) ? MIDDLE : (FIGURE as readonly string[]).includes(k) ? HALF : 0)])) as Record<Part, number>), quirk: quirk(seed) });
/** Rosa, Finn, Nia and Otto */
export const PRESETS: Look[] = [L(11, 1, 0, 5, 0, 0, 1, 0, 0, 0, 0, 0, 0), { ...L(23, 0, 2, 1, 0, 1, 4, 0, 1, 1, 0, 1, 1), eyewear: 1 }, L(37, 0, 0, 3, 0, 2, 0, 4, 0, 3, 0, 2, 2), L(53, 2, 1, 2, 1, 3, 6, 0, 0, 2, 0, 3, 3)];

/* ---- jobs: one choice is a whole person with a face, hair, uniform, hat and tools. Only the build stays. ---- */
/** The costumes end here; the uniforms of the jobs come after them */
export const COSTUMES = 19;
const job = (name: string, suit: number, hat: number, wear: number, eyewear: number, [skin, face, hair, hairColor, eyes, eyeColor, brows, mouth, beard]: number[]) => ({ name, look: { suit, suitColor: 0, hat, hatColor: 0, wear, eyewear, eyewearColor: 0, skin, face, hair, hairColor, eyes, eyeColor, brows, mouth, beard, ...(Object.fromEntries(TUNES.map((k) => [k, MIDDLE])) as Record<(typeof TUNES)[number], number>) } });
export const JOBS = [
  job("Doctor", 19, 0, 7, 0, [1, 0, 2, 2, 4, 1, 3, 0, 0]),
  job("Nurse", 20, 25, 0, 0, [3, 1, 4, 0, 0, 0, 1, 0, 0]),
  job("Chef", 21, 3, 0, 0, [9, 1, 4, 1, 0, 1, 2, 0, 2]),
  job("Police officer", 22, 26, 0, 0, [10, 5, 5, 0, 0, 0, 0, 0, 0]),
  job("Firefighter", 23, 27, 0, 0, [6, 4, 4, 0, 5, 0, 2, 0, 1]),
  job("Pilot", 24, 28, 0, 4, [8, 2, 2, 3, 0, 2, 0, 4, 0]),
  job("Astronaut", 7, 13, 0, 0, [11, 0, 4, 1, 1, 1, 1, 0, 0]),
  job("Builder", 25, 29, 0, 0, [0, 3, 5, 4, 1, 3, 0, 0, 0]),
  job("Farmer", 26, 30, 0, 0, [2, 4, 4, 5, 0, 2, 2, 0, 1]),
  job("Artist", 27, 31, 0, 0, [4, 1, 8, 1, 1, 0, 3, 0, 0]),
  job("Musician", 28, 0, 3, 0, [7, 2, 7, 10, 5, 0, 1, 4, 0]),
  job("Photographer", 29, 0, 2, 0, [9, 5, 2, 4, 1, 3, 0, 0, 0]),
  job("Detective", 30, 32, 0, 0, [1, 2, 4, 2, 5, 4, 2, 4, 2]),
  job("Scientist", 31, 0, 0, 1, [5, 1, 0, 7, 1, 0, 0, 0, 0]),
  job("Office worker", 32, 0, 0, 2, [2, 0, 4, 0, 0, 0, 1, 2, 0]),
  job("Football player", 33, 0, 0, 0, [10, 4, 10, 0, 5, 0, 2, 0, 0]),
  job("Flight attendant", 34, 33, 0, 0, [3, 5, 8, 1, 4, 1, 3, 0, 0]),
  job("Mechanic", 35, 34, 0, 0, [11, 0, 5, 0, 0, 1, 0, 0, 0]),
];
export const hire = (l: Look, i: number): Look => ({ ...l, ...JOBS[i].look });
export const jobOf = (l: Look) => JOBS.findIndex((j) => j.look.suit === l.suit);

/* ---- saved form. Grouped, with a version number, so later versions can still read it. ---- */
export const SCHEMA = 3;
export interface AvatarConfig { schemaVersion: number; body: { type: number; height: number; weight: number }; face: { shape: number; skin: number; eyes: number; eyeColor: number; brows: number; mouth: number; beard: number }; hair: { style: number; color: number }; outfit: { set: number; color: number }; appearance: { wear: number; eyewear: number; eyewearColor: number }; asymmetry: { eye: number; brow: number; mouth: number }; animation: { seed: number }; costume: { suit: number; suitColor: number; hat: number; hatColor: number }; tune: Record<(typeof TUNES)[number], number> }
export const toConfig = (l: Look): AvatarConfig => ({ schemaVersion: SCHEMA, body: { type: l.body, height: l.height, weight: l.weight }, face: { shape: l.face, skin: l.skin, eyes: l.eyes, eyeColor: l.eyeColor, brows: l.brows, mouth: l.mouth, beard: l.beard }, hair: { style: l.hair, color: l.hairColor }, outfit: { set: l.outfit, color: l.outfitColor }, appearance: { wear: l.wear, eyewear: l.eyewear, eyewearColor: l.eyewearColor }, asymmetry: { eye: l.quirk.eye, brow: l.quirk.brow, mouth: l.quirk.mouth }, animation: { seed: l.quirk.seed }, costume: { suit: l.suit, suitColor: l.suitColor, hat: l.hat, hatColor: l.hatColor }, tune: Object.fromEntries(TUNES.map((k) => [k, l[k]])) as AvatarConfig["tune"] });
/** Reads any version. Version 1 was one flat list without body, brows and accessory. Values outside the lists fall back to `base`; something that is no avatar at all gives nothing. */
export function fromConfig(x: unknown, base: Look = PRESETS[0]): Look | undefined {
  if (!x || typeof x !== "object" || Array.isArray(x)) return undefined; const o = x as Record<string, any>, g = (k: string): Record<string, unknown> => (o[k] && typeof o[k] === "object" ? o[k] : {});
  let flat: Record<string, unknown> = o.schemaVersion === undefined ? o : typeof o.schemaVersion === "number" && o.schemaVersion >= 2 ? { body: g("body").type, height: g("body").height, weight: g("body").weight, face: g("face").shape, skin: g("face").skin, eyes: g("face").eyes, eyeColor: g("face").eyeColor, brows: g("face").brows, mouth: g("face").mouth, extra: g("face").extra, beard: g("face").beard, hair: g("hair").style, hairColor: g("hair").color, outfit: g("outfit").set, outfitColor: g("outfit").color, ...g("appearance"), ...g("costume"), ...g("tune") } : {};
  // versions 1 and 2 had one list for both: 1 glasses, 2 beard, 3 both
  const both = flat.extra; if (flat.beard === undefined && Number.isInteger(both) && (both as number) >= 0 && (both as number) < 4) { flat = { ...flat, beard: (both as number) >> 1, eyewear: (both as number) & 1 }; }
  const fits = (k: Part) => Number.isInteger(flat[k]) && (flat[k] as number) >= 0 && (flat[k] as number) < SIZE[k]; if (!PARTS.some(fits)) return undefined;
  const seed = Number.isInteger(g("animation").seed) ? Math.abs(g("animation").seed as number) % 2147483647 : base.quirk.seed, q = quirk(seed), a = g("asymmetry"), asym = (v: unknown, or: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(-ASYM[1], Math.min(ASYM[1], v)) : or);
  return { ...(Object.fromEntries(PARTS.map((k) => [k, fits(k) ? flat[k] : base[k]])) as Record<Part, number>), quirk: { eye: asym(a.eye, q.eye), brow: asym(a.brow, q.brow), mouth: asym(a.mouth, q.mouth), seed } };
}
export const sameLook = (a: Look, b: Look) => PARTS.every((k) => a[k] === b[k]);
export const lookKey = (l: Look) => PARTS.map((k) => l[k]).join("-") + "/" + l.quirk.seed;
/** The hats that belong to no costume */
export const LOOSE = [1, 2, 3, 4, 5, 6, 7];
/** The hood of a costume. The plain suit has none. */
export const hoodOf = (suit: number) => (suit > 1 && suit < COSTUMES ? suit + 6 : 0);
/** One choice for the whole body: a costume with its hood, in its own colors … */
export const dress = (l: Look, suit: number): Look => ({ ...l, suit, suitColor: 0, hat: hoodOf(suit) || loose(l.hat), hatColor: hoodOf(suit) ? 0 : loose(l.hat) && l.hatColor });
/** … or clothes. A hood goes with its costume, a hat of one's own stays. */
export const clothe = (l: Look, outfit: number): Look => ({ ...l, outfit, suit: 0, hat: loose(l.hat), hatColor: loose(l.hat) && l.hatColor });
const loose = (hat: number) => (LOOSE.includes(hat) ? hat : 0);
/** One color for all of it */
export const dye = (l: Look, color: number): Look => (l.suit ? { ...l, suitColor: color, hatColor: l.hat && l.hat === hoodOf(l.suit) ? color : l.hatColor } : { ...l, outfitColor: color });

/** What a local looks like, from the short list of numbers in core/locals.ts */
const ORDER: (Part | "extra")[] = ["body", "face", "skin", "hair", "hairColor", "eyes", "eyeColor", "brows", "mouth", "extra", "outfit", "outfitColor"];
export const localLook = (l: Local): Look => fromConfig({ ...Object.fromEntries(ORDER.map((k, i) => [k, l.look[i]])), wear: 0 }, PRESETS[0])!;
