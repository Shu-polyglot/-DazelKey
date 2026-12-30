import type { City, Space, SpaceKind } from "./types.ts";

/* 都市：位置は地球儀で見やすいように少しだけずらしてある（ヨーロッパなど） */
const C: Record<string, [name: string, country: string, spot: string, lon: number, lat: number, cost: number, stars: number]> = {
  tokyo: ["東京", "日本", "東京タワー", 140, 36, 6, 1],
  honolulu: ["ホノルル", "アメリカ", "ワイキキビーチ", -157, 21, 6, 1],
  sanfrancisco: ["サンフランシスコ", "アメリカ", "ゴールデンゲートブリッジ", -121, 38, 8, 2],
  newyork: ["ニューヨーク", "アメリカ", "自由の女神", -75, 41, 12, 3],
  mexico: ["メキシコシティ", "メキシコ", "太陽のピラミッド", -100, 20, 8, 2],
  lima: ["クスコ", "ペルー", "マチュピチュ", -73, -13, 12, 3],
  rio: ["リオデジャネイロ", "ブラジル", "コルコバードの丘", -45, -21, 8, 2],
  capetown: ["ケープタウン", "南アフリカ", "テーブルマウンテン", 20, -31, 8, 2],
  nairobi: ["ナイロビ", "ケニア", "サバンナ", 36, -2, 12, 3],
  cairo: ["カイロ", "エジプト", "ピラミッド", 30, 28, 8, 2],
  reykjavik: ["レイキャビク", "アイスランド", "オーロラ", -19, 65, 12, 3],
  london: ["ロンドン", "イギリス", "ビッグ・ベン", -3, 55, 8, 2],
  paris: ["パリ", "フランス", "エッフェル塔", 2, 46, 8, 2],
  rome: ["ローマ", "イタリア", "コロッセオ", 14, 41, 8, 2],
  moscow: ["モスクワ", "ロシア", "聖ワシリイ大聖堂", 38, 56, 8, 2],
  ulaanbaatar: ["ウランバートル", "モンゴル", "大草原のゲル", 103, 48, 6, 1],
  beijing: ["北京", "中国", "万里の長城", 115, 40, 8, 2],
  dubai: ["ドバイ", "アラブ首長国連邦", "超高層タワー", 54, 24, 12, 3],
  delhi: ["アグラ", "インド", "タージ・マハル", 78, 26, 8, 2],
  bangkok: ["バンコク", "タイ", "黄金の寺院", 101, 15, 6, 1],
  hongkong: ["香港", "中国", "ビクトリア・ハーバー", 114, 23, 6, 1],
  seoul: ["ソウル", "韓国", "景福宮", 127, 38, 6, 1],
  singapore: ["シンガポール", "シンガポール", "ガーデンズ", 104, 1, 8, 2],
  sydney: ["シドニー", "オーストラリア", "オペラハウス", 149, -33, 12, 3],
};
/* 旅のルート。[どこから, どこへ, あいだのマス数] */
const ROUTES: [string, string, number][] = [
  ["tokyo", "honolulu", 3], ["honolulu", "sanfrancisco", 2],
  ["sanfrancisco", "newyork", 2], ["newyork", "reykjavik", 2], ["reykjavik", "london", 1], ["london", "paris", 0],
  ["sanfrancisco", "mexico", 1], ["mexico", "lima", 2], ["lima", "rio", 2], ["rio", "capetown", 3], ["capetown", "nairobi", 2], ["nairobi", "cairo", 2],
  ["paris", "rome", 0], ["rome", "cairo", 1], ["paris", "moscow", 1], ["moscow", "ulaanbaatar", 3], ["ulaanbaatar", "beijing", 0], ["beijing", "seoul", 0],
  ["cairo", "dubai", 1], ["dubai", "delhi", 1], ["delhi", "bangkok", 1],
  ["bangkok", "hongkong", 1], ["hongkong", "seoul", 1], ["seoul", "tokyo", 0],
  ["bangkok", "singapore", 0], ["singapore", "sydney", 3], ["sydney", "tokyo", 4],
];
const MID: SpaceKind[] = ["plus", "event", "gift", "minus", "plus", "event", "minus", "plus", "gift", "event", "plus", "minus"];

const rad = Math.PI / 180;
export type V3 = [number, number, number];
/** 緯度経度 → 単位ベクトル（three.js の SphereGeometry の UV と同じ向き） */
export const toVec = (lon: number, lat: number): V3 => {
  const p = (lon + 180) * rad, t = (90 - lat) * rad;
  return [-Math.cos(p) * Math.sin(t), Math.cos(t), Math.sin(p) * Math.sin(t)];
};
export const toLonLat = ([x, y, z]: V3): [number, number] => {
  let lon = Math.atan2(z, -x) / rad - 180;
  if (lon < -180) lon += 360;
  return [lon, Math.asin(Math.max(-1, Math.min(1, y))) / rad];
};
const arc = (a: V3, b: V3, t: number): V3 => {
  const w = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))), s = Math.sin(w), p = Math.sin((1 - t) * w) / s, q = Math.sin(t * w) / s;
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
};

function build(): Space[] {
  const S: Space[] = [], at: Record<string, number> = {};
  for (const [key, [name, country, spot, lon, lat, cost, stars]] of Object.entries(C)) {
    const city: City = { key, name, country, spot, cost, stars };
    at[key] = S.length; S.push({ id: S.length, kind: "city", lon, lat, next: [], city });
  }
  let k = 0;
  for (const [a, b, n] of ROUTES) {
    let prev = at[a]; const A = toVec(S[at[a]].lon, S[at[a]].lat), B = toVec(S[at[b]].lon, S[at[b]].lat);
    for (let i = 1; i <= n; i++) {
      const [lon, lat] = toLonLat(arc(A, B, i / (n + 1))), id = S.length;
      S.push({ id, kind: MID[k++ % MID.length], lon, lat, next: [] }); S[prev].next.push(id); prev = id;
    }
    S[prev].next.push(at[b]);
  }
  return S;
}
export const BOARD: readonly Space[] = build();
export const START = 0;
export const CITIES = BOARD.filter((s) => s.city).map((s) => s.id);

/** DIST[a][b]：a から b まで進むのに必要な最少マス数 */
export const DIST: number[][] = BOARD.map((s) => {
  const d = BOARD.map(() => Infinity), q = [s.id]; d[s.id] = 0;
  while (q.length) { const x = q.shift()!; for (const n of BOARD[x].next) if (d[n] === Infinity) { d[n] = d[x] + 1; q.push(n); } }
  return d;
});
