import { JA } from "./ja.ts";

/* English text is the key. tests/i18n.test.ts makes sure that every text has a Japanese version. */
export type Lang = "ja" | "en";
let now: Lang = "en";
export const lang = () => now;
/** A saved choice wins, then the language of the browser */
export const firstLang = (saved: string | null, browser: readonly string[]): Lang => (saved === "ja" || saved === "en" ? saved : (browser[0] ?? "").toLowerCase().startsWith("ja") ? "ja" : "en");
export function useLang(l: Lang) { now = l; }
export function t(text: string, v: Record<string, string | number> = {}): string { const s = now === "ja" ? (JA[text] ?? text) : text; return s.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? "")); }
export type Unit = "step" | "coin" | "card" | "place" | "photo" | "stamp" | "round" | "turn";
const JU: Record<Unit, string> = { step: "マス", coin: "コイン", card: "枚", place: "か所", photo: "枚", stamp: "個", round: "ラウンド", turn: "手番" };
/** "1 step", "7 steps", "7マス" */
export const num = (n: number, u: Unit) => (now === "ja" ? `${n}${JU[u]}` : `${n} ${u}${n === 1 ? "" : "s"}`);
/** 0.333 -> 33.3% */
export const pct = (p: number) => `${Math.round(p * 1000) / 10}%`;
/** "1st", "1位" */
export const nth = (n: number) => (now === "ja" ? `${n}位` : `${n}${["th", "st", "nd", "rd"][n] ?? "th"}`);
