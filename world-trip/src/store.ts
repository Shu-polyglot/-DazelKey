import { dailyPlace, dayNumber } from "./core/daily.ts";
import { PLACES } from "./core/world.ts";
import { fromConfig, toConfig, type Look } from "./avatar.ts";
import { asHero, type Hero } from "./core/rpg.ts";
import { asTrail, type Trail } from "./core/signal.ts";

/* Everything that is kept on this device. Nothing is ever sent. If the browser refuses to save, it lives until the page is closed. */
const PRE = "hotspothunt.", mem = new Map<string, string>();
function read<T>(k: string, or: T, ok: (x: unknown) => boolean): T { try { const s = mem.get(k) ?? localStorage.getItem(PRE + k), x: unknown = s === null ? undefined : JSON.parse(s); return ok(x) ? (x as T) : or; } catch { return or; } }
/** false = kept in memory only */
function write(k: string, x: unknown): boolean { const s = JSON.stringify(x); try { localStorage.setItem(PRE + k, s); mem.delete(k); return true; } catch { mem.set(k, s); return false; } }
const isObj = (x: unknown) => !!x && typeof x === "object" && !Array.isArray(x), isText = (x: unknown) => typeof x === "string", isYes = (x: unknown) => x === true, isList = Array.isArray;

export const saved = {
  lang: () => read<string | null>("lang", null, isText), setLang: (l: string) => write("lang", l),
  /** "tutorial" was shown, "gift" was paid out */
  seen: (k: "tutorial" | "gift") => read("seen." + k, false, isYes), see: (k: "tutorial" | "gift") => write("seen." + k, true),
};

/** Mini-games: play them or let them play themselves, and which ones came up lately */
export const minis = { auto: () => read("mini.auto", false, (x) => typeof x === "boolean"), setAuto: (on: boolean) => write("mini.auto", on), recent: () => read<string[]>("mini.recent", [], (x) => isList(x) && (x as unknown[]).every(isText)), played: (id: string) => write("mini.recent", [...minis.recent().filter((x) => x !== id), id].slice(-30)) };

/** look is missing as long as a person plays with the traveler as it is */
export interface Profile { name: string; look?: Look }
export const NAME_MAX = 12;
export const profile = (seat: number): Profile => { const p = read<Partial<Profile>>("player." + seat, {}, isObj); return { name: typeof p.name === "string" ? p.name.slice(0, NAME_MAX) : "", look: fromConfig((p as { avatar?: unknown }).avatar) ?? fromConfig(p.look) }; };
/** An earlier version could keep a photo here. It is no longer used, so it is deleted from this device. */
export const dropPhotos = () => { for (let i = 0; i < 4; i++) if (typeof (read<Record<string, unknown>>("player." + i, {}, isObj).avatar ?? 0) === "string") setProfile(i, {}); };
export const setProfile = (seat: number, p: Partial<Profile>) => { const n = { ...profile(seat), ...p }; return write("player." + seat, { name: n.name, avatar: n.look && toConfig(n.look) }); };

/** Level, bag, quests and friends of a seat. Kept from trip to trip. */
export const hero = (seat: number): Hero => asHero(read<unknown>("hero." + seat, null, () => true));
export const saveHero = (seat: number, h: Hero) => write("hero." + seat, { schemaVersion: 1, ...h });

/** Signals of a seat: found, still calling, abilities that were explained */
export const trail = (seat: number): Trail => asTrail(read<unknown>("signal." + seat, null, () => true));
export const saveTrail = (seat: number, t: Trail) => write("signal." + seat, { schemaVersion: 1, ...t });

export interface Visit { n: number; first: string }
const KEYS = new Set(PLACES.map((p) => p.key));
export const passport = () => { const v = read<Record<string, Visit>>("passport", {}, isObj); return Object.fromEntries(Object.entries(v).filter(([k, x]) => KEYS.has(k) && x && typeof x.n === "number" && typeof x.first === "string")); };
/** true = a new stamp */
export function visit(key: string): boolean { const v = passport(), old = v[key]; v[key] = { n: (old?.n ?? 0) + 1, first: old?.first ?? new Date().toISOString() }; write("passport", v); return !old; }

/** Places whose discovery was made, with the day of the last one */
const finds = () => read<Record<string, number>>("daily", {}, isObj);
export const daily = () => { const day = dayNumber(new Date()), key = dailyPlace(day), f = finds(); return { key, found: f[key] === day, all: Object.keys(f).filter((k) => KEYS.has(k)) }; };
/** true = just found. There is no streak on purpose: a day without playing changes nothing. */
export function discover(key: string): boolean { const d = daily(); if (d.found || d.key !== key) return false; write("daily", { ...finds(), [key]: dayNumber(new Date()) }); return true; }

export interface Record1 { name: string; you: boolean; chara: number; rank: number; points: number; rounds: number; players: number; at: string; look?: Look }
const LIST = 50;
interface Book { games: number; wins: number; list: Record1[] }
export const records = (): Book => { const b = read<Partial<Book>>("records", {}, isObj); return { games: Number(b.games) || 0, wins: Number(b.wins) || 0, list: isList(b.list) ? b.list.filter((r) => r && typeof r.points === "number" && typeof r.name === "string" && r.chara in [0, 1, 2, 3]).map((r) => ({ ...r, look: r.look ? fromConfig(r.look) : undefined })) : [] }; };
export function addRecords(r: Record1[]) { const b = records(); write("records", { games: b.games + 1, wins: b.wins + (r.some((x) => x.rank === 1) ? 1 : 0), list: [...b.list, ...r].sort((x, y) => y.points - x.points).slice(0, LIST) }); }
export const clearRecords = () => write("records", {});
