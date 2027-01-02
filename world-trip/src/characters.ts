/* Every character of the game: six groups, one choice. A character is a whole figure; there is nothing to put together. Each one is modelled in view/cast.ts. */
export const GROUPS = [
  { id: "human", name: "Human", list: ["Explorer", "Pilot", "Chef", "Scientist", "Doctor", "Sprinter", "Soccer Player", "Baseball Player", "Basketball Player", "Tennis Player", "Swimmer", "Boxer", "Judoka", "Skier", "Golfer", "Police Officer", "Firefighter", "Teacher", "Astronaut", "Detective", "Pirate", "Samurai", "Knight", "King", "Queen", "Cowboy", "Ninja"] },
  { id: "fantasy", name: "Fantasy", list: ["Dragon", "Witch", "Wizard", "Fairy", "Elf", "Knight", "Goblin", "Orc", "Dwarf", "Mermaid", "Sorcerer", "Necromancer", "Warlock", "Paladin", "Archer", "Bard", "Alchemist", "Gnome", "Troll", "Ogre", "Pixie", "Dryad", "Genie", "Djinn", "Shapeshifter", "Dark Elf", "Fairy Queen", "Enchanted Armor"] },
  { id: "animal", name: "Animal", list: ["Cat", "Dog", "Fox", "Bear", "Rabbit", "Penguin", "Shark", "Crocodile", "Monkey", "Owl", "Lion", "Tiger", "Elephant", "Giraffe", "Zebra", "Wolf", "Deer", "Panda", "Koala", "Kangaroo", "Gorilla", "Sloth", "Raccoon", "Squirrel", "Hedgehog", "Bat", "Duck", "Chicken", "Pig", "Cow", "Horse", "Sheep", "Frog", "Snake", "Eagle", "Peacock", "Flamingo", "Dolphin"] },
  { id: "monster", name: "Monster", list: ["Ghost", "Zombie", "Vampire", "Demon", "Slime", "Skeleton", "Frankenstein", "Mummy", "Werewolf", "Blob", "Cyclops", "Mimic", "Headless Horseman", "Banshee", "Reaper", "Gargoyle", "Tentacle Monster", "Eyeball Monster", "Pumpkin Monster", "Swamp Monster", "Shadow Creature", "Lava Monster", "Ice Monster", "Mushroom Monster", "Mutant Beast", "Spider Monster", "Living Doll", "Scarecrow", "Plague Doctor", "Cursed Knight", "Three-Headed Monster", "Sludge Monster"] },
  { id: "scifi", name: "Sci-Fi", list: ["Robot", "Alien", "Android", "Cyborg", "Astronaut", "Space Creature", "Mutant", "Alien Insect", "Space Ranger", "Space Pirate", "Alien Captain", "Robot Soldier", "Battle Droid", "Mech Pilot", "Hologram", "AI Core", "Space Explorer", "Time Traveler", "Galactic Emperor", "Mad Scientist", "Space Jellyfish", "Plasma Creature", "Cyber Ninja", "Space Bounty Hunter", "Robot Butler", "Alien Warrior", "Space Engineer", "UFO Being", "Clone", "Galactic Police", "Intergalactic Merchant"] },
  { id: "mythical", name: "Mythical", list: ["Phoenix", "Unicorn", "Griffin", "Centaur", "Pegasus", "Kitsune", "Hydra", "Cerberus", "Minotaur", "Sphinx", "Basilisk", "Kraken", "Leviathan", "Chimera", "Manticore", "Wyvern", "Roc", "Hippogriff", "Kelpie", "Selkie", "Baku", "Kappa", "Tengu", "Oni", "Yeti", "Bigfoot", "Naga", "Qilin", "Kirin", "Fafnir", "Fenrir", "Jormungandr", "Thunderbird", "Harpy", "Satyr", "Gorgon"] },
] as const;
/** The id of a character, such as "animal.fox" or "human.police-officer". This is all that is saved. */
export type Look = string;
export type Sex = "m" | "f";
export interface Character { id: Look; group: number; name: string; /** only people */ sex?: Sex }
const ROYAL: Record<string, Sex> = { King: "m", Queen: "f" };
/** Every job exists as a man and as a woman. The king and the queen are such a pair themselves. */
export const CHARACTERS: Character[] = GROUPS.flatMap((g, group) => g.list.flatMap((name): Character[] => { const id = `${g.id}.${name.toLowerCase().replace(/ /g, "-")}`; if (group) return [{ id, group, name }]; if (ROYAL[name]) return [{ id, group, name, sex: ROYAL[name] }]; return [{ id: id + "-m", group, name, sex: "m" }, { id: id + "-f", group, name: name === "Cowboy" ? "Cowgirl" : name, sex: "f" }]; }));
const BY = new Map(CHARACTERS.map((c) => [c.id, c]));
export const character = (id: Look) => BY.get(id) ?? CHARACTERS[0];
/** The same job as the other sex */
export const partner = (id: Look): Look => (id === "human.king" ? "human.queen" : id === "human.queen" ? "human.king" : id.replace(/-[mf]$/, (x) => (x === "-m" ? "-f" : "-m")));
/** Who the four seats are until somebody chooses */
export const PRESETS: Look[] = ["human.explorer-f", "scifi.robot", "fantasy.wizard", "animal.fox"];
/** What the computer wears instead when somebody has chosen its character, so no two on the board look the same */
export const SPARES: Look[] = ["human.pirate-m", "scifi.alien", "mythical.unicorn", "animal.bear"];
/** Anything that is no character (also an avatar of an earlier version) gives nothing, and the seat plays as it is */
export const readLook = (x: unknown): Look | undefined => (typeof x !== "string" ? undefined : x === "human.athlete" ? "human.sprinter-m" : BY.has(x) ? x : BY.has(x + "-m") ? x + (FIRST.has(x) ? "-f" : "-m") : undefined);
/** People chosen before there were two of each: these were women */
const FIRST = new Set(["explorer", "doctor", "police-officer", "teacher", "astronaut"].map((k) => "human." + k));
