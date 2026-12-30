import { ITEM_KEYS, REGIONS, T, type Item, type RegionKey } from "./regions.ts";
import type { Mode, SpaceKind } from "./types.ts";

/* ---- Quests, levels, locals. Progress belongs to a person and is carried from trip to trip.
   Rewards are choices, looks and small helps: levels never make anyone walk faster. ---- */
/** What counts for a quest. keys = only these; other = each one counts once */
export interface Goal { type: "visit" | "stamp" | "photo" | "ride" | "mini" | "hot" | "talk" | "land" | "local" | "side" | "win" | "item"; n: number; keys?: string[]; other?: true }
export interface Quest { id: string; region?: RegionKey; name: string; text: string; goal: Goal; coins: number; xp: number; item?: Item }
const Q = (region: RegionKey, id: string, name: string, text: string, goal: Goal, coins: number, item?: Item): Quest => ({ id: region + "-" + id, region, name, text, goal, coins, xp: 25, item });
const M = (id: string, name: string, text: string, goal: Goal, coins: number, xp: number, item?: Item): Quest => ({ id: "main-" + id, name, text, goal, coins, xp, item });
const to = (...keys: string[]): Goal => ({ type: "visit", n: keys.length, keys, other: true }), modes = (n: number, ...keys: Mode[]): Goal => ({ type: "ride", n, keys }), land = (n: number, ...keys: SpaceKind[]): Goal => ({ type: "land", n, keys });

export const MAIN: Quest[] = [
  M("1", T("1. First seal", "第1章 はじめの印"), T("Get a stamp from any city.", "どこかの都市でスタンプを1個もらう"), { type: "stamp", n: 1 }, 2, 20),
  M("2", T("2. New friends", "第2章 出会い"), T("Talk to locals in 2 different regions.", "2つの地域で地元の人と話す"), { type: "talk", n: 2, other: true }, 2, 25, "sweets"),
  M("3", T("3. A helping hand", "第3章 力になる"), T("Complete 1 regional quest.", "地域クエストを1つ達成する"), { type: "side", n: 1 }, 3, 30, "charm"),
  M("4", T("4. Weather and people", "第4章 風土を知る"), T("Live through 3 regional events.", "地域イベントを3回体験する"), { type: "local", n: 3 }, 3, 35, "gear"),
  M("5", T("5. Six seals", "第5章 六つの印"), T("Collect 6 stamps. Earlier trips count.", "スタンプを合計6個集める（旅をまたいで数える）"), { type: "stamp", n: 6 }, 4, 45, "ticket"),
  M("6", T("6. Known everywhere", "第6章 世界に知られて"), T("Complete 5 regional quests.", "地域クエストを5つ達成する"), { type: "side", n: 5 }, 5, 60, "boots"),
  M("7", T("7. Legend of the road", "終章 旅の伝説"), T("Win a trip.", "旅で1位になる"), { type: "win", n: 1 }, 0, 80),
];
export const SIDE: Quest[] = [
  Q("atlantic", "letter", T("Letter across the sea", "海をこえる手紙"), T("Carry a letter to Dakar, Madrid or New York City.", "ダカール、マドリード、ニューヨークのどこかへ手紙を届ける"), { type: "visit", n: 1, keys: ["dakar", "madrid", "newyork"] }, 3), Q("atlantic", "crew", T("One of the crew", "船の仲間"), T("Take 2 ferries.", "フェリーに2回乗る"), modes(2, "ferry"), 4, "ticket"),
  Q("europe", "tour", T("The grand tour", "グランドツアー"), T("Visit Madrid and Athens.", "マドリードとアテネをたずねる"), to("madrid", "athens"), 4), Q("europe", "bake", T("Recipe hunt", "レシピさがし"), T("Stop on 2 market spaces.", "市場マスに2回止まる"), land(2, "market"), 3, "snack"),
  Q("north", "aurora", T("Chasing the aurora", "オーロラを追って"), T("Take a photo in Reykjavik or Anchorage.", "レイキャビクかアンカレジで写真をとる"), { type: "photo", n: 1, keys: ["reykjavik", "anchorage"] }, 4, "gear"), Q("north", "drift", T("On the wind", "風にのって"), T("Fly in a balloon.", "気球に1回乗る"), modes(1, "balloon"), 3),
  Q("nafrica", "caravan", T("Caravan route", "隊商の道"), T("Visit Cairo and Dubai.", "カイロとドバイをたずねる"), to("cairo", "dubai"), 4), Q("nafrica", "tea", T("Tea under the stars", "星空のお茶会"), T("Stop on 2 rest spaces.", "休けいマスに2回止まる"), land(2, "rest"), 3, "charm"),
  Q("safrica", "ranger", T("Ranger for a day", "一日レンジャー"), T("Take a photo in Nairobi or Cape Town.", "ナイロビかケープタウンで写真をとる"), { type: "photo", n: 1, keys: ["nairobi", "capetown"] }, 4), Q("safrica", "rail", T("Cape to Cairo", "ケープからカイロへ"), T("Take 2 trains.", "列車に2回乗る"), modes(2, "train"), 4, "ticket"),
  Q("sasia", "prayer", T("Prayer flags", "祈りの旗"), T("Bring flags to Kathmandu and Mumbai.", "カトマンズとムンバイに旗を届ける"), to("kathmandu", "mumbai"), 4), Q("sasia", "season", T("Learn the seasons", "季節を学ぶ"), T("Live through 2 regional events.", "地域イベントを2回体験する"), { type: "local", n: 2 }, 3, "gear"),
  Q("easia", "silk", T("Silk road, last stop", "シルクロードの終点"), T("Visit Beijing and Tokyo.", "北京と東京をたずねる"), to("beijing", "tokyo"), 4), Q("easia", "game", T("Arcade champion", "ゲームセンターの王者"), T("Come 1st in a mini-game.", "ミニゲームで1位になる"), { type: "mini", n: 1 }, 3, "map"),
  Q("seasia", "boats", T("River and sea", "川と海"), T("Visit Bangkok and Manila.", "バンコクとマニラをたずねる"), to("bangkok", "manila"), 4), Q("seasia", "party", T("Festival season", "お祭りの季節"), T("Stop on a festival space.", "お祭りマスに1回止まる"), land(1, "festival"), 3, "sweets"),
  Q("oceania", "reef", T("Reef patrol", "サンゴ礁の見まわり"), T("Take a photo in Cairns, Sydney or Honolulu.", "ケアンズ、シドニー、ホノルルのどこかで写真をとる"), { type: "photo", n: 1, keys: ["cairns", "sydney", "honolulu"] }, 4), Q("oceania", "coast", T("Coast to coast", "海岸から海岸へ"), T("Visit Perth and Auckland.", "パースとオークランドをたずねる"), to("perth", "auckland"), 4, "boots"),
  Q("namerica", "road", T("The long road", "長い道"), T("Visit Los Angeles and Vancouver.", "ロサンゼルスとバンクーバーをたずねる"), to("losangeles", "vancouver"), 4), Q("namerica", "hot", T("Breaking news", "特ダネ"), T("Be first at a hot spot.", "ホットスポットに一番のりする"), { type: "hot", n: 1 }, 4, "map"),
  Q("latin", "band", T("The missing singer", "消えた歌手"), T("Ask around in Havana and Lima.", "ハバナとリマで聞きこみをする"), to("havana", "lima"), 4), Q("latin", "step", T("Feel the rhythm", "リズムにのって"), T("Stop on 2 chance spaces.", "チャンスマスに2回止まる"), land(2, "chance"), 3, "snack"),
];
const ALL = new Map([...MAIN, ...SIDE].map((q) => [q.id, q])); export const questOf = (id: string) => ALL.get(id)!;
export const MAX_SIDE = 3, UNDERDOG = 2;

/* ---- the locals: one per region, met at every named place there ---- */
export interface Local { region: RegionKey; name: string; job: string; hello: string; friend: string; sells: Item; look: number[] }
const N = (region: RegionKey, name: string, job: string, hello: string, friend: string, sells: Item, ...look: number[]): Local => ({ region, name, job, hello, friend, sells, look });
/* look: body, face, skin, hair, hair color, eyes, eye color, brows, mouth, extra, outfit, outfit color */
export const LOCALS: Local[] = [
  N("atlantic", T("Sol", "ソル"), T("harbour master", "港長"), T("Every road starts at my pier. Need a hand?", "どの道もうちの桟橋から始まる。手を貸そうか？"), T("My favourite sailor! What will it be?", "よう、いちばんの船乗り！今日は何だい？"), "snack", 2, 4, 4, 4, 7, 0, 1, 1, 0, 2, 3, 7),
  N("europe", T("Camille", "カミーユ"), T("baker", "パン職人"), T("Bonjour! Up since four, like every baker.", "ボンジュール！パン屋の朝は4時から。"), T("I kept the last croissant for you.", "最後のクロワッサン、とっておいたよ。"), "sweets", 0, 0, 1, 5, 2, 0, 3, 0, 0, 0, 0, 8),
  N("north", T("Sigrún", "シグルン"), T("hot spring guide", "温泉ガイド"), T("No bad weather here, only bad clothes.", "悪い天気はない。悪い服があるだけ。"), T("Your ears are red. Come inside!", "耳が真っ赤だよ。入って入って！"), "gear", 1, 1, 0, 6, 5, 0, 2, 0, 0, 0, 5, 4),
  N("nafrica", T("Youssef", "ユセフ"), T("felucca captain", "帆船の船長"), T("The river is patient. Are you?", "川は気が長い。あなたはどうかな？"), T("Tea first, then business, my friend.", "まずはお茶だ、友よ。話はそれから。"), "map", 1, 0, 4, 4, 0, 0, 0, 2, 0, 2, 2, 8),
  N("safrica", T("Wanjiru", "ワンジル"), T("park ranger", "国立公園のレンジャー"), T("Quiet. The elephants were here first.", "しーっ。ここはゾウが先輩。"), T("The herd asked about you. Really!", "群れがあなたを待ってたよ。ほんとに！"), "boots", 1, 0, 6, 10, 0, 0, 0, 1, 0, 0, 3, 5),
  N("sasia", T("Tenzin", "テンジン"), T("mountain guide", "山岳ガイド"), T("Slowly, slowly. The mountain waits.", "ゆっくり、ゆっくり。山はにげない。"), T("You breathe like one of us now.", "もう山の民の息づかいだね。"), "charm", 1, 1, 3, 4, 0, 2, 0, 1, 0, 0, 3, 0),
  N("easia", T("Haruka", "ハルカ"), T("train conductor", "車掌"), T("Welcome aboard. Doors close in one minute.", "ご乗車ありがとうございます。発車まで1分です。"), T("Right on time, as always!", "今日も定刻どおりですね！"), "ticket", 0, 0, 1, 5, 0, 1, 0, 0, 0, 0, 3, 7),
  N("seasia", T("Somchai", "ソムチャイ"), T("tuk-tuk driver", "トゥクトゥク運転手"), T("Where to? I know every shortcut.", "どこまで？近道なら全部知ってるよ。"), T("For you, special price. Always.", "きみなら、いつでも特別価格。"), "snack", 2, 1, 3, 7, 0, 2, 0, 1, 1, 0, 4, 3),
  N("oceania", T("Mia", "ミア"), T("reef diver", "サンゴ礁のダイバー"), T("G'day! The reef looks great this week.", "グッダイ！今週のサンゴは最高だよ。"), T("Mate! The turtles missed you.", "おかえり！カメたちがさびしがってた。"), "boots", 1, 0, 2, 2, 5, 0, 2, 0, 1, 0, 5, 1),
  N("namerica", T("Jordan", "ジョーダン"), T("bush pilot", "辺境パイロット"), T("Fog, snow, moose on the runway. Busy day.", "霧に雪、滑走路にヘラジカ。いそがしい日だ。"), T("Copilot! The seat is still yours.", "よう副操縦士！席はあけてあるよ。"), "map", 2, 4, 5, 9, 0, 0, 0, 2, 0, 1, 3, 9),
  N("latin", T("Valentina", "バレンティーナ"), T("band leader", "バンドリーダー"), T("Can you clap in time? Then stay!", "手拍子できる？なら仲間だね！"), T("The band plays better when you are here.", "あなたがいると演奏がのるんだ。"), "sweets", 1, 0, 3, 0, 1, 4, 1, 0, 1, 0, 0, 6),
];
export const localIn = (k: RegionKey) => LOCALS.find((l) => l.region === k)!;
/** From this friendship on the help is better and the goods are cheaper */
export const FRIEND = 3;

/* ---- a person's own progress ---- */
export interface Doing { id: string; n: number; seen: string[] }
export interface Hero { xp: number; items: Item[]; quests: Doing[]; main: Doing | null; done: string[]; friends: Record<string, number> }
export const fresh = (): Hero => ({ xp: 0, items: [], quests: [], main: { id: MAIN[0].id, n: 0, seen: [] }, done: [], friends: {} });
/** Experience for what happens on a trip */
export const XP = { stamp: 8, talk: 5, local: 4, photo: 3, hot: 6, mini: 5, trip: 25 };
export const MAX_LEVEL = 10;
/** Total experience needed for a level */
export const xpFor = (level: number) => ((level - 1) * (level + 4) * 20) / 2;
export const levelOf = (xp: number) => { let l = 1; while (l < MAX_LEVEL && xp >= xpFor(l + 1)) l++; return l; };
export const bagSize = (h: Hero) => 3 + (levelOf(h.xp) >= 4 ? 1 : 0) + (levelOf(h.xp) >= 7 ? 1 : 0);
/** Things to wear that come with a level. The first one is no accessory. */
export const GEAR = [{ name: "Nothing", level: 1 }, { name: "Scarf", level: 2 }, { name: "Camera", level: 3 }, { name: "Headphones", level: 5 }, { name: "Expedition pack", level: 6 }, { name: "Cape", level: 8 }, { name: "Gold medal", level: 10 }];

/** Saved data is checked piece by piece; whatever does not fit is dropped, the rest is kept */
export function asHero(x: unknown): Hero {
  const h = fresh(); if (!x || typeof x !== "object") return h; const o = x as Record<string, unknown>, int = (v: unknown, max: number) => (Number.isInteger(v) && (v as number) >= 0 ? Math.min(max, v as number) : 0), list = (v: unknown) => (Array.isArray(v) ? v : []);
  const doing = (v: any): Doing | null => { const q = v && typeof v === "object" && typeof v.id === "string" ? ALL.get(v.id) : undefined; return q ? { id: q.id, n: Math.min(q.goal.n - 1, int(v.n, 99)), seen: list(v.seen).filter((k): k is string => typeof k === "string").slice(0, 40) } : null; };
  h.xp = int(o.xp, 99999); h.done = [...new Set(list(o.done).filter((k): k is string => typeof k === "string" && ALL.has(k)))]; h.quests = list(o.quests).map(doing).filter((d): d is Doing => !!d && !d.id.startsWith("main-") && !h.done.includes(d.id)).filter((d, i, a) => a.findIndex((e) => e.id === d.id) === i).slice(0, MAX_SIDE);
  const next = MAIN.find((q) => !h.done.includes(q.id)), m = doing(o.main); h.main = !next ? null : m?.id === next.id ? m : { id: next.id, n: 0, seen: [] };
  const f = o.friends && typeof o.friends === "object" ? (o.friends as Record<string, unknown>) : {}; for (const r of REGIONS) { const n = int(f[r.key], 99); if (n) h.friends[r.key] = n; }
  h.items = list(o.items).filter((k): k is Item => ITEM_KEYS.includes(k as Item)).slice(0, bagSize(h)); return h;
}
/** The next quest a region has for this person */
export const offer = (h: Hero, k: RegionKey) => (h.quests.length >= MAX_SIDE ? undefined : SIDE.find((q) => q.region === k && !h.done.includes(q.id) && !h.quests.some((d) => d.id === q.id)));
/** Something happened. Returns the quests that moved on; finished ones have n = goal. */
export function advance(h: Hero, type: Goal["type"], key: string): Doing[] {
  const out: Doing[] = []; for (const d of h.main ? [h.main, ...h.quests] : h.quests) { const g = questOf(d.id).goal; if (g.type !== type || (g.keys && !g.keys.includes(key)) || (g.other && d.seen.includes(key)) || d.n >= g.n) continue; d.n++; if (g.other) d.seen.push(key); out.push(d); } return out;
}
