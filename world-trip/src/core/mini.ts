/* The mini-games as data: what the rules of the trip need to know about them, so a server could run them too. How a game looks and plays is in src/mini/index.ts.
   To add one: a line here and its player there. Everything else (rounds, duels, prizes, the last-placed traveler's choice) works by itself. */
export type Pair = [en: string, ja: string];
type Rand = () => number;
/** pt: points. ms: time, less is better. up: time somebody lasted, more is better */
export type Unit = "pt" | "ms" | "up";
export interface Mini {
  id: string; name: Pair; /** a few words, and the whole rule */ short: Pair; rule: Pair; unit: Unit; better: "high" | "low"; /** longest playing time in seconds */ sec: number;
  /** everybody is in the picture at the same time, computer travelers too, so the game itself says how they did */ live: boolean;
  /** what a weak and a strong traveler reach when the game is not shown but only worked out */ range: [number, number];
}
export const MINIS: Mini[] = [
  { id: "platform_survival", name: ["PLATFORM SURVIVAL", "プラットフォーム・サバイバル"], short: ["Stay up. Don't fall!", "落ちずに最後まで残ろう"], rule: ["Run and jump on a floating island. Red tiles shake and fall. Whoever falls is out. The last one standing wins; after 3 minutes everybody who is left shares first place.", "空に浮かぶ島の上で走ってジャンプ。赤くなってゆれた足場はくずれます。落ちたら脱落。最後まで残った人の勝ち。3分たったら、残っている全員が1位です。"], unit: "up", better: "high", sec: 180, live: true, range: [90000, 168000] },
  { id: "hot_potato", name: ["HOT POTATO", "ホットポテト"], short: ["Don't hold the bomb!", "爆弾を持ったまま爆発させるな！"], rule: ["One of you holds a bomb. Touch somebody to pass it on. Whoever holds it when it goes off is out. The holder runs 1.2 times as fast. The last one left wins.", "だれか1人が爆弾を持っています。ほかの人にさわると渡せます。爆発したとき持っていた人が脱落。爆弾を持っている人は1.2倍速く走れます。最後の1人になった人の勝ち。"], unit: "up", better: "high", sec: 300, live: true, range: [14000, 52000] },
];
export const miniOf = (id: string) => MINIS.find((m) => m.id === id) ?? MINIS[0];
/** A result that is only worked out: the same chances for everybody, with a little difference between the four seats */
const KNACK = [0.52, 0.48, 0.5, 0.5];
export function cpuScore(g: Mini, chara: number | null, r: Rand): number { const x = Math.max(0, Math.min(1, (chara === null ? 0.5 : KNACK[chara]) + (r() + r() - 1) * 0.5)); return Math.round(g.range[0] + (g.range[1] - g.range[0]) * x); }
/** All of them in random order, lately played ones at the end */
export function order(r: Rand, recent: string[] = []): string[] { const mix = (a: string[]) => { for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(r() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; }, all = MINIS.map((m) => m.id); return [...mix(all.filter((i) => !recent.includes(i))), ...all.filter((i) => recent.includes(i)).sort((a, b) => recent.indexOf(a) - recent.indexOf(b))]; }
