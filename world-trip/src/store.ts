import { dailyPlace, dayNumber } from "./core/daily.ts";
import { PLACES } from "./core/world.ts";
import { fromConfig, toConfig, type Look } from "./avatar.ts";
import { modern } from "./core/game.ts";
import type { GameState } from "./core/types.ts";

/* Everything that is kept on this device. Nothing is ever sent. If the browser refuses to save, it lives until the page is closed. */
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

/** look is missing as long as a person plays with the traveler as it is */
export interface Profile { name: string; look?: Look }
export const NAME_MAX = 12;
export const profile = (seat: number): Profile => { const p = read<Partial<Profile>>("player." + seat, {}, isObj); return { name: typeof p.name === "string" ? p.name.slice(0, NAME_MAX) : "", look: fromConfig((p as { avatar?: unknown }).avatar) ?? fromConfig(p.look) }; };
/** An earlier version could keep a photo here. It is no longer used, so it is deleted from this device. */
export const dropPhotos = () => { for (let i = 0; i < 4; i++) if (typeof (read<Record<string, unknown>>("player." + i, {}, isObj).avatar ?? 0) === "string") setProfile(i, {}); };
export const setProfile = (seat: number, p: Partial<Profile>) => { const n = { ...profile(seat), ...p }; return write("player." + seat, { name: n.name, avatar: n.look && toConfig(n.look) }); };

/** The trip that is going on. Saved after every action, so it survives a reload. Anything that does not look like a trip is ignored. */
export const trip = {
  save: (s: GameState) => write("trip", s), clear: () => write("trip", null),
  /** A trip of an earlier version with too many computer travelers goes on in the sizes of today */
  load: () => { const s = trip.raw(); return s && modern(s); }, changed: () => { const s = trip.raw(); return !!s && modern(s) !== s; },
  raw: () => read<GameState | null>("trip", null, (x) => { const s = x as GameState; return isObj(x) && s.v === 2 && s.phase !== "over" && isList(s.players) && s.players.length > 0 && s.players.every((p) => isObj(p) && isList(p.hand) && isList(p.photos) && isObj(p.ledger) && p.pos >= 0) && isList(s.hot) && isList(s.order) && isList(s.bag) && s.order.length === s.players.length; }),
};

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

export interface Record1 { name: string; you: boolean; chara: number; rank: number; photos: number; coins: number; rounds: number; players: number; at: string; look?: Look }
const LIST = 50;
interface Book { games: number; wins: number; list: Record1[] }
export const records = (): Book => { const b = read<Partial<Book>>("photos", {}, isObj); return { games: Number(b.games) || 0, wins: Number(b.wins) || 0, list: isList(b.list) ? b.list.filter((r) => r && typeof r.photos === "number" && typeof r.coins === "number" && typeof r.name === "string" && r.chara in [0, 1, 2, 3]).map((r) => ({ ...r, look: r.look ? fromConfig(r.look) : undefined })) : [] }; };
export function addRecords(r: Record1[]) { const b = records(); write("photos", { games: b.games + 1, wins: b.wins + (r.some((x) => x.rank === 1) ? 1 : 0), list: [...b.list, ...r].sort((x, y) => y.photos - x.photos || y.coins - x.coins).slice(0, LIST) }); }
export const clearRecords = () => write("photos", {});

/** The finished souvenir photos, as pictures. They stay on this device; the oldest go first when there are many. */
const SHELF = 48; let shelf: [string, string][] | null = null;
const photos = () => (shelf ??= read<[string, string][]>("album", [], (x) => isList(x) && (x as unknown[]).every((e) => isList(e) && isText((e as unknown[])[0]) && String((e as unknown[])[1]).startsWith("data:image/jpeg"))));
export const album = { get: (id: string) => photos().find((e) => e[0] === id)?.[1], keep: (id: string, src: string) => { shelf = [...photos().filter((e) => e[0] !== id), [id, src] as [string, string]].slice(-SHELF); write("album", shelf); } };
