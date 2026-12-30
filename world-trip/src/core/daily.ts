import { PLACES } from "./world.ts";

/* One place a day to discover. It has no effect on the game. Every place comes round again within DAILY.length days, so nothing can be missed for good. */
export const FACTS: Record<string, string> = {
  paris: "The Eiffel Tower grows by several centimeters in summer, because warm iron expands.",
  cairo: "The Great Pyramid of Giza was the tallest building in the world for more than 3,800 years.",
  tokyo: "Tokyo began as a fishing village called Edo.",
  sydney: "The roof of the Sydney Opera House is covered with more than one million tiles.",
  rio: "The name Rio de Janeiro means \"River of January\".",
  newyork: "The Statue of Liberty was a gift from the people of France.",
  madrid: "Madrid is one of the highest capital cities in Europe, about 650 meters above the sea.",
  reykjavik: "Most homes in Reykjavik are heated with hot water from under the ground.",
  athens: "The first modern Olympic Games were held in Athens in 1896.",
  moscow: "Saint Basil's Cathedral has domes in many colors, and no two look the same.",
  dakar: "Dakar stands on the westernmost point of mainland Africa.",
  nairobi: "Nairobi has a national park with wild lions right next to the city.",
  capetown: "Wild penguins live on a beach near Cape Town.",
  dubai: "The Burj Khalifa in Dubai is 828 meters tall.",
  mumbai: "Mumbai was once seven separate islands.",
  kathmandu: "Nepal has the only national flag that is not a rectangle.",
  baikal: "Lake Baikal is the deepest lake in the world.",
  beijing: "The Forbidden City in Beijing was home to emperors for about 500 years.",
  bangkok: "The full ceremonial name of Bangkok is one of the longest place names in the world.",
  singapore: "Singapore is a city, an island and a country at the same time.",
  manila: "The Philippines, the country around Manila, has more than 7,000 islands.",
  cairns: "Cairns is a gateway to the Great Barrier Reef, the largest coral reef system in the world.",
  perth: "The quokka, a small animal that seems to smile, lives on an island near Perth.",
  auckland: "Auckland is built on a field of about 50 volcanoes.",
  anchorage: "Around midsummer, Anchorage has more than 19 hours of daylight.",
  vancouver: "Stanley Park in Vancouver is larger than Central Park in New York.",
  losangeles: "The Hollywood Sign first read \"Hollywoodland\".",
  honolulu: "Surfing has been part of life in Hawaii for hundreds of years.",
  mexico: "Mexico City was built on the site of an Aztec city that stood on an island in a lake.",
  havana: "Many cars from the 1950s still drive through the streets of Havana.",
  lima: "It hardly ever rains in Lima, although the city lies by the sea.",
  buenosaires: "The tango was born around Buenos Aires and Montevideo.",
};
export const DAILY = PLACES.filter((p) => p.kind !== "start").map((p) => p.key);
/** Calendar days on the player's own clock */
export const dayNumber = (d: Date) => Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
/** 13 and 32 share no factor, so 32 days in a row are 32 different places */
export const dailyPlace = (day: number) => DAILY[(((day * 13) % DAILY.length) + DAILY.length) % DAILY.length];
