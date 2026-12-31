import { PLACES } from "./world.ts";

/* One place a day to discover. It has no effect on the game. Every place comes round again within DAILY.length days, so nothing can be missed for good. */
export const FACTS: Record<string, string> = {
  france: "The Eiffel Tower grows about 15 cm in summer, because the iron gets warm.",
  spain: "Spain has more than 40 World Heritage sites.",
  greece: "Greece has thousands of islands. People live on only about 200 of them.",
  egypt: "The Great Pyramid was the tallest building in the world for more than 3,800 years.",
  kenya: "Nairobi in Kenya has a national park with lions and giraffes right next to the city.",
  india: "The number zero as we use it today was first written about in India.",
  thailand: "The full name of Bangkok, the capital of Thailand, is one of the longest place names in the world.",
  china: "The Great Wall is not one wall but many, built over some 2,000 years.",
  australia: "The Great Barrier Reef in Australia is the largest coral reef system in the world.",
  usa: "The Statue of Liberty was a present from France.",
  peru: "The potato comes from the Andes. Peru grows thousands of kinds.",
  brazil: "Brazil shares a border with almost every country in South America. Only Chile and Ecuador have none.",
  finland: "Finland has more saunas than cars, people like to say. There are about three million of them.",
  westcoast: "The Hollywood Sign first read \"Hollywoodland\".",
  hongkong: "Hong Kong has more skyscrapers than any other city in the world.",
  panama: "A ship going through the Panama Canal is lifted 26 meters above the sea and lowered again.",
  newzealand: "In 1893 New Zealand became the first country where women could vote for parliament.",
  southafrica: "South Africa has twelve official languages, and one of them is a sign language.",
};
export const DAILY = PLACES.filter((p) => p.kind !== "start").map((p) => p.key);
/** Calendar days on the player's own clock */
export const dayNumber = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
/** 7 and 18 share no factor, so 18 days in a row are 18 different places */
export const dailyPlace = (day: number) => DAILY[(((day * 7) % DAILY.length) + DAILY.length) % DAILY.length];
