import type { Place } from "./types.ts";

/* ---- The world as data: START in Japan, 12 countries with hot spots, 3 airports and 3 seaports ---- */
const P = (key: string, kind: Place["kind"], name: string, lon: number, lat: number, toy: string, city = ""): Place => ({ key, kind, name, lon, lat, toy, ...(city ? { city } : {}) });
/* Real positions, nudged a few degrees where the toys would touch. toy = the model in view/landmarks.ts */
export const PLACES: Place[] = [
  P("start", "start", "Japan", 139, 39, "tokyo"),
  P("france", "country", "France", 4, 50, "paris"),
  P("spain", "country", "Spain", -8, 37, "madrid"),
  P("greece", "country", "Greece", 24, 41, "athens"),
  P("egypt", "country", "Egypt", 30, 23, "cairo"),
  P("kenya", "country", "Kenya", 38, -3, "nairobi"),
  P("india", "country", "India", 77, 21, "mumbai"),
  P("thailand", "country", "Thailand", 100, 10, "bangkok"),
  P("china", "country", "China", 107, 40, "beijing"),
  P("australia", "country", "Australia", 140, -28, "sydney"),
  P("usa", "country", "United States", -77, 42, "newyork"),
  P("peru", "country", "Peru", -74, -15, "lima"),
  P("brazil", "country", "Brazil", -46, -14, "rio"),
  P("finland", "airport", "Finland", 27, 64, "baikal"),
  P("westcoast", "airport", "US West Coast", -119, 39, "losangeles"),
  P("hongkong", "airport", "Hong Kong", 117, 22, "manila"),
  P("panama", "seaport", "Panama", -80, 11, "havana"),
  P("newzealand", "seaport", "New Zealand", 174, -42, "auckland"),
  P("southafrica", "seaport", "South Africa", 23, -31, "capetown"),
];
/** Roads you can walk */
export const ROADS: [string, string][] = [
  ["start", "china"], ["start", "hongkong"], ["start", "westcoast"], ["start", "australia"],
  ["china", "hongkong"], ["china", "finland"], ["china", "india"], ["hongkong", "thailand"], ["thailand", "india"], ["thailand", "australia"], ["australia", "newzealand"], ["newzealand", "peru"], ["newzealand", "westcoast"],
  ["india", "egypt"], ["india", "kenya"], ["egypt", "greece"], ["egypt", "kenya"], ["egypt", "spain"], ["kenya", "southafrica"], ["southafrica", "australia"], ["southafrica", "brazil"],
  ["greece", "france"], ["greece", "finland"], ["france", "spain"], ["france", "finland"], ["spain", "brazil"], ["spain", "usa"],
  ["finland", "usa"], ["usa", "westcoast"], ["usa", "panama"], ["westcoast", "panama"], ["panama", "peru"], ["panama", "brazil"], ["peru", "brazil"],
];
/** Hot spots come in sets of three countries that share one of these */
export const THEMES = [{ name: "Shopping", icon: "market" }, { name: "Sightseeing", icon: "camera" }, { name: "Taste", icon: "food" }] as const;
/** What the souvenir photo shows in every country: shopping, sightseeing, taste */
export const SOUVENIRS: Record<string, [string, string, string]> = {
  france: ["Perfume bottles", "Eiffel Tower", "Croissants"], spain: ["Painted fans", "Guitar plaza", "Paella"], greece: ["Olive soap", "Marble temple", "Greek salad"], egypt: ["Papyrus pictures", "The pyramids", "Date sweets"],
  kenya: ["Bead necklaces", "Safari camp", "Grilled corn"], india: ["Silk scarves", "Spice market", "Curry"], thailand: ["Woven baskets", "Golden spires", "Mango with sticky rice"], china: ["Tea sets", "Great Wall", "Dumplings"],
  australia: ["Boomerangs", "Harbour shells", "Meat pie"], usa: ["Baseball caps", "City skyline", "Hamburger"], peru: ["Alpaca hats", "Llama terraces", "Ceviche"], brazil: ["Beach sandals", "Hilltop statue", "Barbecue"],
};
export const COUNTRIES = PLACES.filter((p) => p.kind === "country").map((p) => p.key);
/** "france.1" = the photo of the second kind, taken in France */
export const photoId = (key: string, theme: number) => `${key}.${theme}`;
export const photoOf = (id: string) => { const [key, n] = id.split("."); return { key, theme: Number(n) }; };
