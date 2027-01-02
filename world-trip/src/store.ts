import { readLook, type Look } from "./characters.ts";
import { modern } from "./core/game.ts";
import type { GameState } from "./core/types.ts";

/* Everything that is kept on this device. Nothing is sent, except that somebody who plays together shows name and character to the others in the room. If the browser refuses to save, it lives until the page is closed. */
const PRE = "hotspothunt.", mem = new Map<string, string>();
function read<T>(k: string, or: T, ok: (x: unknown) => boolean): T { try { const s = mem.get(k) ?? localStorage.getItem(PRE + k), x: unknown = s === null ? undefined : JSON.parse(s); return ok(x) ? (x as T) : or; } catch { return or; } }
/** false = kept in memory only */
function write(k: string, x: unknown): boolean { const s = JSON.stringify(x); try { localStorage.setItem(PRE + k, s); mem.delete(k); return true; } catch { mem.set(k, s); return false; } }
const isObj = (x: unknown) => !!x && typeof x === "object" && !Array.isArray(x), isText = (x: unknown) => typeof x === "string", isYes = (x: unknown) => x === true, isList = Array.isArray;

export const saved = {
  lang: () => read<string | null>("lang", null, isText), setLang: (l: string) => write("lang", l),
    seen: (k: "tutorial") => read("seen." + k, false, isYes), see: (k: "tutorial") => write("seen." + k, true),
};

/** Mini-games: play them or let them play themselves, and which ones came up lately */
export const minis = { auto: () => read("mini.auto", false, (x) => typeof x === "boolean"), setAuto: (on: boolean) => write("mini.auto", on), recent: () => read<string[]>("mini.recent", [], (x) => isList(x) && (x as unknown[]).every(isText)), played: (id: string) => write("mini.recent", [...minis.recent().filter((x) => x !== id), id].slice(-30)) };

/** How the 3D games are played on this device */
export const rig = { sense: () => read<number>("rig.sense", 1, (x) => x === 0.6 || x === 1 || x === 1.6), setSense: (x: number) => write("rig.sense", x), quality: () => read<"auto" | "high" | "low">("rig.quality", "auto", (x) => x === "auto" || x === "high" || x === "low"), setQuality: (x: "auto" | "high" | "low") => write("rig.quality", x), /** what the mouse does in a running game: steer = run toward the cursor, look = turn the view */ mouse: () => read<"steer" | "look">("rig.mouse", "steer", (x) => x === "steer" || x === "look"), setMouse: (x: "steer" | "look") => write("rig.mouse", x), /** empty places of a room are filled by the computer */ bots: () => read<boolean>("rig.bots", true, (x) => typeof x === "boolean"), setBots: (x: boolean) => write("rig.bots", x) };

/** The room this device was in, so that a reload or an empty battery does not lose the place. on = a trip is going on and nobody has left it on purpose */
export interface Berth { code: string; key: string; at: number; on: boolean }
export const berth = { load: () => { const b = read<Berth | null>("room", null, (x) => isObj(x) && isText((x as Berth).code) && isText((x as Berth).key) && typeof (x as Berth).at === "number"); return b && Date.now() - b.at < 23 * 3600e3 ? b : null; }, save: (b: Berth) => write("room", b), clear: () => write("room", null) };

/** look is missing as long as nobody has chosen: then the seat plays with its own character */
export interface Profile { name: string; look?: Look }
export const NAME_MAX = 12;
export const profile = (seat: number): Profile => { const p = read<Partial<Profile>>("player." + seat, {}, isObj); return { name: typeof p.name === "string" ? p.name.slice(0, NAME_MAX) : "", look: readLook(p.look) }; };
/** Earlier versions kept an avatar here, or even a photo. It is no longer used, so it is deleted from this device. */
export const dropAvatars = () => { for (let i = 0; i < 4; i++) if (read<Record<string, unknown>>("player." + i, {}, isObj).avatar !== undefined) setProfile(i, {}); };
export const setProfile = (seat: number, p: Partial<Profile>) => { const n = { ...profile(seat), ...p }; return write("player." + seat, { name: n.name, look: n.look }); };

/** The trip that is going on. Saved after every action, so it survives a reload. Anything that does not look like a trip is ignored. */
export const trip = {
  save: (s: GameState) => write("trip", s), clear: () => write("trip", null),
  /** A trip of an earlier version with too many computer travelers goes on in the sizes of today */
  load: () => { const s = trip.raw(); return s && modern(s); }, changed: () => { const s = trip.raw(); return !!s && modern(s) !== s; },
  raw: () => read<GameState | null>("trip", null, (x) => { const s = x as GameState; return isObj(x) && s.v === 2 && s.phase !== "over" && isList(s.players) && s.players.length > 0 && s.players.every((p) => isObj(p) && isList(p.hand) && isList(p.photos) && isObj(p.ledger) && p.pos >= 0) && isList(s.hot) && isList(s.order) && isList(s.bag) && s.order.length === s.players.length; }),
};

/** The finished souvenir photos, as pictures. They stay on this device; the oldest go first when there are many. */
const SHELF = 48; let shelf: [string, string][] | null = null;
const photos = () => (shelf ??= read<[string, string][]>("album", [], (x) => isList(x) && (x as unknown[]).every((e) => isList(e) && isText((e as unknown[])[0]) && String((e as unknown[])[1]).startsWith("data:image/jpeg"))));
export const album = { get: (id: string) => photos().find((e) => e[0] === id)?.[1], keep: (id: string, src: string) => { shelf = [...photos().filter((e) => e[0] !== id), [id, src] as [string, string]].slice(-SHELF); write("album", shelf); } };
