/* Every character of the game: six groups, one choice. A character is a whole figure; there is nothing to put together. Each one is modelled in view/cast.ts. */
export const GROUPS = [
  { id: "human", name: "Human", list: ["Explorer", "Pilot", "Chef", "Scientist", "Doctor", "Athlete", "Police Officer", "Firefighter", "Teacher", "Astronaut", "Detective", "Pirate", "Samurai", "Knight", "King", "Queen", "Cowboy", "Ninja"] },
  { id: "fantasy", name: "Fantasy", list: ["Dragon", "Witch", "Wizard", "Fairy", "Elf", "Knight", "Goblin", "Orc", "Dwarf", "Mermaid"] },
  { id: "animal", name: "Animal", list: ["Cat", "Dog", "Fox", "Bear", "Rabbit", "Penguin", "Shark", "Crocodile", "Monkey", "Owl"] },
  { id: "monster", name: "Monster", list: ["Ghost", "Zombie", "Vampire", "Demon", "Slime", "Skeleton", "Frankenstein", "Mummy", "Werewolf", "Blob"] },
  { id: "scifi", name: "Sci-Fi", list: ["Robot", "Alien", "Android", "Cyborg", "Astronaut", "Space Creature", "Mutant", "Alien Insect"] },
  { id: "mythical", name: "Mythical", list: ["Phoenix", "Unicorn", "Griffin", "Centaur", "Pegasus", "Kitsune", "Hydra", "Cerberus", "Minotaur"] },
] as const;
/** The id of a character, such as "animal.fox" or "human.police-officer". This is all that is saved. */
export type Look = string;
export interface Character { id: Look; group: number; name: string }
export const CHARACTERS: Character[] = GROUPS.flatMap((g, group) => g.list.map((name) => ({ id: `${g.id}.${name.toLowerCase().replace(/ /g, "-")}`, group, name })));
const BY = new Map(CHARACTERS.map((c) => [c.id, c]));
export const character = (id: Look) => BY.get(id) ?? CHARACTERS[0];
/** Who the four seats are until somebody chooses */
export const PRESETS: Look[] = ["human.explorer", "scifi.robot", "fantasy.wizard", "animal.fox"];
/** What the computer wears instead when somebody has chosen its character, so no two on the board look the same */
export const SPARES: Look[] = ["human.pirate", "scifi.alien", "mythical.unicorn", "animal.bear"];
/** Anything that is no character (also an avatar of an earlier version) gives nothing, and the seat plays as it is */
export const readLook = (x: unknown): Look | undefined => (typeof x === "string" && BY.has(x) ? x : undefined);
