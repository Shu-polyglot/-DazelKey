import type { Mode, Place } from "./types.ts";

/* ---- The map as data. To add a place: one line in PLACES, at least two ROADS, an event in events.ts and (optional) a model in view/landmarks.ts ---- */
const B: Mode = "bus", T: Mode = "train", F: Mode = "ferry", H: Mode = "balloon", A: Mode = "plane";
const P = (key: string, kind: Place["kind"], name: string, code: string, lon: number, lat: number, sight: string, ...modes: Mode[]): Place => ({ key, kind, name, code, lon, lat, sight, modes });
/* Positions are nudged from the real map so the toys have room */
export const PLACES: Place[] = [
  P("start", "start", "START", "GO", -37, 31, "Festival Island", F, A),
  P("paris", "city", "Paris", "PAR", 5, 53, "Eiffel Tower", B, T, A),
  P("cairo", "city", "Cairo", "CAI", 31, 25, "The Pyramids", B, T, F, A),
  P("tokyo", "city", "Tokyo", "TYO", 143, 39, "Tower and Pagoda", F, A),
  P("sydney", "city", "Sydney", "SYD", 150, -36, "Harbour Shells", B, T, F, A),
  P("rio", "city", "Rio", "RIO", -42, -19, "Hilltop Statue", B, T, F, A),
  P("newyork", "city", "New York City", "NYC", -74, 45, "Skyline", B, T, F, A),
  P("madrid", "stop", "Madrid", "MAD", -7, 37, "Guitar Plaza", B, T),
  P("reykjavik", "stop", "Reykjavik", "REY", -24, 67, "Hot Springs", F, H),
  P("athens", "stop", "Athens", "ATH", 25, 41, "Marble Temple", B, F),
  P("moscow", "stop", "Moscow", "MOW", 46, 58, "Onion Domes", T, B),
  P("dakar", "stop", "Dakar", "DKR", -14, 12, "Drum Beach", B, F),
  P("nairobi", "stop", "Nairobi", "NBO", 38, -4, "Safari Camp", T, H),
  P("capetown", "stop", "Cape Town", "CPT", 21, -36, "Table Mountain", T, F),
  P("dubai", "stop", "Dubai", "DXB", 56, 22, "Sky Needle", F, A, H),
  P("mumbai", "stop", "Mumbai", "BOM", 76, 14, "Spice Market", B, T, F),
  P("kathmandu", "stop", "Kathmandu", "KTM", 84, 35, "Mountain Shrine", T, H),
  P("baikal", "stop", "Lake Baikal", "BAI", 97, 60, "Log Cabins", T, B),
  P("beijing", "stop", "Beijing", "BJS", 113, 43, "Great Wall", T, B),
  P("bangkok", "stop", "Bangkok", "BKK", 102, 16, "Golden Spires", T, B),
  P("singapore", "stop", "Singapore", "SIN", 107, -8, "Garden Domes", T, F, A),
  P("manila", "stop", "Manila", "MNL", 126, 12, "Lantern Bay", F, B),
  P("cairns", "stop", "Cairns", "CNS", 147, -10, "Coral Reef", T, F),
  P("perth", "stop", "Perth", "PER", 116, -33, "Red Desert", T, F, H),
  P("auckland", "stop", "Auckland", "AKL", 176, -40, "Geyser Park", F, B),
  P("anchorage", "stop", "Anchorage", "ANC", -148, 64, "Northern Lights", H, B),
  P("vancouver", "stop", "Vancouver", "YVR", -122, 53, "Totem Forest", T, B),
  P("losangeles", "stop", "Los Angeles", "LAX", -119, 33, "Movie Hill", T, F, A),
  P("honolulu", "stop", "Honolulu", "HNL", -158, 23, "Surf Beach", F, B),
  P("mexico", "stop", "Mexico City", "MEX", -99, 17, "Step Pyramid", B, T, H),
  P("havana", "stop", "Havana", "HAV", -73, 22, "Classic Cars", F, B),
  P("lima", "stop", "Lima", "LIM", -78, -12, "Llama Terraces", B, H, F),
  P("buenosaires", "stop", "Buenos Aires", "BUE", -61, -38, "Tango Street", T, B),
];
/** Roads you can walk: from, to, sideways bend (degrees) */
export const ROADS: [string, string, number?][] = [
  ["start", "newyork", -4], ["start", "madrid", 3], ["start", "dakar", -4], ["start", "havana", 3],
  ["newyork", "reykjavik", 6], ["reykjavik", "paris", 4], ["paris", "madrid"], ["paris", "moscow", 3], ["paris", "athens", -2], ["athens", "moscow", -3], ["madrid", "dakar", -6],
  ["athens", "cairo", -2], ["cairo", "dubai", -2], ["cairo", "nairobi", 3], ["cairo", "dakar", 1], ["moscow", "dubai", 4], ["moscow", "baikal", 4],
  ["dakar", "nairobi", -6], ["nairobi", "capetown", 3], ["nairobi", "mumbai", -5], ["dubai", "mumbai", 2], ["mumbai", "kathmandu", 2], ["mumbai", "bangkok", 4],
  ["kathmandu", "beijing", -2], ["dubai", "kathmandu", 3], ["baikal", "beijing", -1], ["baikal", "tokyo", 9], ["beijing", "tokyo", -3], ["beijing", "bangkok", 3], ["bangkok", "singapore", -2], ["bangkok", "manila", 3],
  ["manila", "tokyo", -4], ["manila", "cairns", 3], ["singapore", "perth", -3], ["singapore", "cairns", -5], ["perth", "sydney", -5], ["cairns", "sydney", 2], ["cairns", "auckland", 8], ["sydney", "auckland", -4],
  ["perth", "capetown", 7], ["capetown", "rio", 6], ["dakar", "rio", -4], ["rio", "buenosaires", 2], ["rio", "lima", 4], ["lima", "buenosaires", -4], ["lima", "havana", -3], ["lima", "mexico", 5],
  ["havana", "newyork", -3], ["mexico", "havana", 3], ["mexico", "losangeles", 3], ["losangeles", "newyork", -4], ["losangeles", "vancouver", 3], ["vancouver", "newyork", 5], ["vancouver", "anchorage", 4], ["anchorage", "honolulu", -4], ["honolulu", "losangeles", 5],
];
/** Train lines: get on anywhere, get off at any other station of the line */
export const RAILS: string[][] = [["madrid", "paris", "moscow", "baikal", "beijing"], ["cairo", "nairobi", "capetown"], ["newyork", "losangeles"], ["vancouver", "losangeles", "mexico"], ["mumbai", "kathmandu"], ["bangkok", "singapore"], ["perth", "sydney", "cairns"], ["rio", "buenosaires"]];
/** Ferry crossings, with way points that keep the ship on the water */
export const FERRIES: { a: string; b: string; via?: [number, number][] }[] = [
  { a: "start", b: "newyork" }, { a: "start", b: "reykjavik" }, { a: "newyork", b: "havana", via: [[-66, 34]] }, { a: "havana", b: "rio", via: [[-52, 17], [-30, -2]] }, { a: "rio", b: "capetown", via: [[-12, -34]] }, { a: "dakar", b: "rio" },
  { a: "athens", b: "cairo" }, { a: "cairo", b: "dubai", via: [[40, 16], [52, 11], [62, 18]] }, { a: "dubai", b: "mumbai" }, { a: "mumbai", b: "singapore", via: [[84, 2]] }, { a: "singapore", b: "perth", via: [[104, -22]] }, { a: "singapore", b: "manila", via: [[116, 4]] },
  { a: "manila", b: "tokyo", via: [[136, 24]] }, { a: "manila", b: "cairns", via: [[138, 4]] }, { a: "cairns", b: "sydney", via: [[158, -22]] }, { a: "sydney", b: "auckland" }, { a: "honolulu", b: "losangeles" }, { a: "losangeles", b: "lima", via: [[-114, 10], [-94, -8]] }, { a: "perth", b: "capetown", via: [[70, -42]] },
];
/** Fares in coins */
export const COST: Record<Mode, number> = { bus: 1, train: 3, ferry: 3, balloon: 2, plane: 12 };
/** Bus, train and ferry leave you a move after the ride; balloon and plane end the turn */
export const PERK: Record<Mode, { name: string; note: string }> = {
  bus: { name: "Bus", note: "Next place, then move" }, train: { name: "Train", note: "Any station, then 1 card" }, ferry: { name: "Ferry", note: "Across the sea, then 1 card" },
  balloon: { name: "Balloon", note: "The wind picks 1 of 3. Free photo there" }, plane: { name: "Plane", note: "Any airport, ends your turn" },
};
