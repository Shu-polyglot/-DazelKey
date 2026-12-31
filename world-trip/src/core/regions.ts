import { BOARD, far } from "./board.ts";

/* ---- The real world behind the board: regions, climates, seas, deserts and mountains.
   Nothing here changes a space or a road. Every text is written once in both languages; ja.ts picks up WORDS. ---- */
export const WORDS: Record<string, string> = {};
export const T = (en: string, ja: string) => { WORDS[en] = ja; return en; };

export type RegionKey = "europe" | "north" | "nafrica" | "safrica" | "sasia" | "easia" | "seasia" | "oceania" | "namerica" | "latin";
export interface Region { key: RegionKey; name: string; climate: string; places: string[] }
const R = (key: RegionKey, name: string, climate: string, ...places: string[]): Region => ({ key, name, climate, places });
export const REGIONS: Region[] = [
  R("europe", T("Europe", "ヨーロッパ"), T("mild, four seasons", "温帯・四季がある"), "france", "spain", "greece"),
  R("north", T("The Far North", "北極圏のまわり"), T("cold, long winters", "寒帯・長い冬"), "finland"),
  R("nafrica", T("North Africa and Arabia", "北アフリカ・アラビア"), T("hot desert climate", "砂漠気候"), "egypt"),
  R("safrica", T("East and Southern Africa", "東・南アフリカ"), T("savanna, wet and dry seasons", "サバナ気候・雨季と乾季"), "kenya", "southafrica"),
  R("sasia", T("South Asia", "南アジア"), T("monsoon climate, high mountains", "モンスーン気候・高山"), "india"),
  R("easia", T("East Asia and Siberia", "東アジア・シベリア"), T("four seasons, frozen north", "四季がある・北は極寒"), "start", "china"),
  R("seasia", T("Southeast Asia", "東南アジア"), T("tropical rainforest climate", "熱帯雨林気候"), "thailand", "hongkong"),
  R("oceania", T("Oceania and the Pacific", "オセアニア・太平洋"), T("dry inland, green coasts", "内陸は乾燥・海岸は緑"), "australia", "newzealand"),
  R("namerica", T("North America", "北アメリカ"), T("wide plains, snowy winters", "大平原・雪の冬"), "usa", "westcoast"),
  R("latin", T("Latin America", "中南米"), T("tropics, rainforest and high Andes", "熱帯雨林・アンデス高地"), "panama", "peru", "brazil"),
];
export const region = (k: RegionKey) => REGIONS.find((r) => r.key === k)!;
const HOME = new Map(REGIONS.flatMap((r) => r.places.map((p) => [p, r.key] as const)));
/** Every space belongs to the region of the nearest named place */
export const REGION_OF: RegionKey[] = BOARD.map((b) => HOME.get((b.place ?? BOARD.filter((x) => x.place).reduce((a, x) => (far(x, b) < far(a, b) ? x : a)).place!).key)!);

export type Land = "sea" | "desert" | "peak" | "jungle" | "plain" | "ice" | "isle";
/** Seas, deserts, ranges and plains with their real position (centre and half size in degrees). Drawn on the map, and named when a traveler is there. */
export interface Area { name: string; kind: Land; lon: number; lat: number; w: number; h: number }
const A = (kind: Land, name: string, lon: number, lat: number, w: number, h: number): Area => ({ kind, name, lon, lat, w, h });
export const AREAS: Area[] = [
  A("sea", T("North Atlantic", "北大西洋"), -48, 41, 20, 12), A("sea", T("South Atlantic", "南大西洋"), -14, -23, 22, 18), A("sea", T("North Pacific", "北太平洋"), -160, 41, 30, 14), A("sea", T("South Pacific", "南太平洋"), -125, -24, 45, 24), A("sea", T("Indian Ocean", "インド洋"), 76, -19, 26, 18), A("sea", T("Western Pacific", "西太平洋"), 160, 14, 16, 14),
  A("sea", T("Mediterranean Sea", "地中海"), 14, 36, 13, 3.5), A("sea", T("Arabian Sea", "アラビア海"), 64, 10, 9, 7), A("sea", T("Bay of Bengal", "ベンガル湾"), 90, 9, 7, 7), A("sea", T("South China Sea", "南シナ海"), 115, 6, 7, 8), A("sea", T("Caribbean Sea", "カリブ海"), -77, 12, 9, 4), A("sea", T("Tasman Sea", "タスマン海"), 163, -40, 8, 8), A("sea", T("Norwegian Sea", "ノルウェー海"), -4, 68, 11, 5), A("sea", T("Gulf of Alaska", "アラスカ湾"), -143, 53, 9, 5), A("sea", T("Sea of Japan", "日本海"), 135, 41, 5, 4), A("sea", T("Southern Ocean", "南極海"), 65, -44, 45, 7),
  A("desert", T("Sahara", "サハラ砂漠"), 8, 22, 24, 8), A("desert", T("Arabian Desert", "アラビア砂漠"), 46, 26, 9, 7), A("desert", T("Gobi Desert", "ゴビ砂漠"), 102, 44, 10, 5), A("desert", T("Great Sandy Desert", "グレートサンディー砂漠"), 129, -25, 12, 7), A("desert", T("Kalahari", "カラハリ砂漠"), 20, -24, 7, 7), A("desert", T("Sonoran Desert", "ソノラ砂漠"), -111, 32, 6, 6), A("desert", T("Atacama", "アタカマ砂漠"), -70, -24, 3.5, 8),
  A("peak", T("Himalayas", "ヒマラヤ山脈"), 84, 38, 13, 6), A("peak", T("Alps", "アルプス山脈"), 13, 47, 6, 3), A("peak", T("Rocky Mountains", "ロッキー山脈"), -112, 45, 7, 8), A("peak", T("Andes", "アンデス山脈"), -70, -14, 5, 9), A("peak", T("Ural Mountains", "ウラル山脈"), 60, 62, 5, 7), A("peak", T("Ethiopian Highlands", "エチオピア高原"), 39, 9, 6, 6), A("peak", T("Scandinavia", "スカンディナビア"), 18, 64, 8, 6), A("peak", T("Great Dividing Range", "グレートディバイディング山脈"), 147, -24, 4, 8),
  A("jungle", T("Amazon Rainforest", "アマゾン熱帯雨林"), -60, -4, 11, 8), A("jungle", T("Congo Rainforest", "コンゴ熱帯雨林"), 20, -1, 9, 7), A("jungle", T("Borneo Rainforest", "ボルネオ熱帯雨林"), 113, 0, 6, 4), A("jungle", T("Mekong Forests", "メコンの森"), 103, 20, 6, 5),
  A("plain", T("Great Plains", "グレートプレーンズ"), -97, 42, 7, 9), A("plain", T("European Plain", "ヨーロッパ平原"), 25, 53, 14, 5), A("plain", T("Siberian Taiga", "シベリアのタイガ"), 100, 62, 28, 6), A("plain", T("Pampas", "パンパ"), -62, -34, 6, 6), A("plain", T("Serengeti", "セレンゲティ"), 33, -8, 6, 6), A("plain", T("Deccan Plateau", "デカン高原"), 78, 19, 6, 6), A("plain", T("North China Plain", "華北平原"), 116, 36, 7, 6),
  A("ice", T("Greenland", "グリーンランド"), -42, 72, 14, 7), A("ice", T("Alaska", "アラスカ"), -152, 65, 13, 6), A("ice", T("Canadian Arctic", "カナダ北極圏"), -95, 66, 18, 7), A("isle", T("Hawaii", "ハワイ諸島"), -157, 21, 7, 5), A("isle", T("New Zealand", "ニュージーランド"), 173, -41, 6, 6),
];
const off = (a: Area, b: { lon: number; lat: number }) => Math.hypot(((((b.lon - a.lon) % 360) + 540) % 360 - 180) / a.w, (b.lat - a.lat) / a.h);
/** The sea, desert or range a space lies in; nothing if it is just somewhere near a named place */
export const AREA_OF: (Area | undefined)[] = BOARD.map((b) => (b.place ? undefined : AREAS.filter((a) => off(a, b) < 1.05).sort((x, y) => off(x, b) - off(y, b))[0]));
/** The named place closest to every space */
export const NEAR_OF: string[] = BOARD.map((b) => (b.place ?? BOARD.filter((x) => x.place).reduce((a, x) => (far(x, b) < far(a, b) ? x : a)).place!).key);

