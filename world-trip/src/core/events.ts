import { LOCAL, type Item } from "./regions.ts";
import type { SpaceKind } from "./types.ts";

/* ---- Events as data. An event has 2-3 answers; an answer has one or more possible results.
   The effect chips on screen are drawn from this data, so what a button promises is always what happens. ---- */
/** c: coins, d: draw cards, z: only one card next move, w: walk on now (minus = back), all: coins for everyone else, take: coins from the leader, fly: a free flight ("goal" = best next stop, "any" = random place), photo: free souvenir photo of this place, pass: the next ride is free */
export interface Effect { c?: number; d?: number; z?: true; w?: number; all?: number; take?: number; fly?: "goal" | "any"; photo?: true; pass?: true; /** put this into the bag */ item?: Item;
  /** special spaces: coins from traveler `at`, trade places (steps = what you gain), freeze stamps, carry a bomb */
  steal?: number; at?: number; swap?: number; steps?: number; freeze?: true; bomb?: true }
export interface Outcome { p: number; text: string; fx: Effect; bad?: true }
/** who = the traveler that {who} in the texts stands for */
export interface Answer { label: string; cost: number; out: Outcome[]; who?: number; /** counts for the pity rule */ risk?: true; /** only with this item, which is used up */ need?: Item }
export interface Event { id: string; title: string; text: string; answers: Answer[] }

const sure = (label: string, text: string, fx: Effect, cost = 0): Answer => ({ label, cost, out: [{ p: 1, text, fx }] });
/** p = chance of the first result, in percent */
const risk = (label: string, p: number, good: string, a: Effect, bad: string, b: Effect, cost = 0): Answer => ({ label, cost, out: [{ p: p / 100, text: good, fx: a }, { p: 1 - p / 100, text: bad, fx: b }] });
const E = (id: string, title: string, text: string, ...answers: Answer[]): Event => ({ id, title, text, answers });

/** One of these when you land on a space of that kind */
export const DECK: Partial<Record<SpaceKind, Event[]>> = {
  chance: [
    E("wind", "Strong wind!", "Your map is flying away.", risk("Chase it", 60, "Got it, and far ahead!", { w: 4 }, "It took you the wrong way.", { w: -2 }), sure("Let it go", "Someone gives you two coins for your trouble.", { c: 2 })),
    E("short", "A shortcut?", "A sign points into the forest.", risk("Take it", 50, "It really was shorter!", { w: 5 }, "Lost for hours.", { c: -2 }), sure("Stay on the road", "Steady steps.", { w: 2 })),
    E("wallet", "A lost wallet", "It lies on the road.", sure("Hand it in", "The owner thanks you.", { c: 2, d: 1 }), risk("Look for the owner", 50, "A big reward!", { c: 6 }, "Nobody around.", {})),
    E("race", "Street race", "Runners wave you in.", risk("Run!", 55, "You fly past them!", { w: 6 }, "Out of breath.", { z: true }), sure("Cheer", "The crowd likes you.", { c: 2 })),
    E("coin", "Wishing well", "Throw in a coin?", risk("Make a wish", 45, "Wish granted!", { fly: "goal" }, "Your coins float back up.", { c: 2 }, 2), sure("Watch the fish", "That was calming.", { d: 1 })),
    E("van", "Friendly van", "The driver opens the door.", sure("Hop in", "Thanks for the lift!", { w: 3 }), sure("Mystery tour", "Where are we?", { fly: "any" })),
    E("rain", "Sudden rain", "Dark clouds roll in.", sure("Wait it out", "Warm tea, and you win at cards.", { c: 4, z: true }), sure("Dance on", "Splash, splash!", { w: 2 })),
    E("photo", "Photo contest", "Which picture do you send?", sure("The sunset", "A nice little prize.", { c: 2 }), risk("The odd selfie", 35, "First prize!", { c: 8 }, "The jury is confused.", {})),
    E("monkey", "Cheeky monkey", "It is holding your bag.", sure("Trade a snack", "Deal! It shows you a path.", { d: 2 }, 2), risk("Grab the bag", 50, "Quick hands!", { c: 4 }, "Quicker monkey.", { c: -2 })),
    E("luck", "Lucky wheel", "Give it a spin?", risk("Big wheel", 40, "Jackpot!", { fly: "goal" }, "Round and round...", { w: -3 }), sure("Small wheel", "A small win.", { c: 2 })),
  ],
  market: [
    E("bazaar", "Market day", "What will you buy?", sure("Fast shoes", "Zoom!", { w: 5 }, 2), sure("Energy drink", "You can feel it.", { d: 3 }, 2), sure("Just look", "Free sample!", { c: 2 })),
    E("trader", "Street trader", "Buy or sell?", risk("Surprise box", 60, "Full of coins!", { c: 8 }, "Only confetti.", {}, 2), sure("Sell postcards", "Sold out!", { c: 4, z: true })),
    E("guide", "Guide for hire", "They know every road.", sure("Hire the guide", "Follow me!", { w: 8 }, 4), sure("Ask for a tip", "Turn left at the tree.", { d: 1 })),
    E("deal", "Last-minute deal", "One seat left.", sure("Best next stop", "Up, up and away!", { fly: "goal" }, 4), sure("Mystery flight", "Surprise!", { fly: "any" }), sure("Ask for a voucher", "Your next ride is on them.", { pass: true }, 2)),
  ],
  festival: [
    E("parade", "Street parade", "Join in?", sure("Dance along", "Left, right, spin!", { w: 4 }), sure("Throw confetti", "Everybody cheers!", { c: 6, all: 2 })),
    E("fire", "Fireworks night", "Find a good spot.", sure("On the hill", "What a view of the road!", { d: 2 }), sure("By the stalls", "You win at the stalls.", { c: 4 })),
    E("contest", "Song contest", "The stage is yours.", risk("Sing!", 50, "Standing ovation!", { c: 10 }, "Polite applause.", { c: 2 }), sure("Challenge the leader", "You win the duet.", { take: 3 })),
  ],
  rest: [
    E("camp", "Camp site", "How will you rest?", sure("Sleep well", "Fresh legs.", { d: 2 }), sure("Tell stories", "Great evening.", { c: 2, d: 1 })),
    E("bench", "Cozy cafe", "Sit down for a while?", sure("Strong coffee", "Wide awake!", { w: 3 }), sure("Warm cake", "Coins under the plate.", { c: 2 }), sure("Long nap", "Zzz...", { d: 2 })),
    E("spa", "Hot bath", "Ahh...", sure("Quick dip", "Relaxed.", { d: 2 }), risk("Stay all day", 50, "You meet a travel agent!", { c: 6 }, "Too relaxed to run.", { z: true })),
  ],
};

/** Every place has its own story */
export const STORY: Record<string, Event> = Object.fromEntries([
  E("start", "Festival Island", "The band is warming up.", sure("Grab a snack", "Tasty!", { c: 2 }), sure("Stretch", "Ready to go.", { d: 2 })),
  E("paris", "Cafe under the tower", "What is your plan?", sure("Paint a picture", "Sold on the spot.", { c: 4 }), risk("Race up the tower", 60, "You can see your next road!", { d: 3 }, "So many stairs.", { z: true })),
  E("cairo", "At the pyramids", "A camel looks at you.", sure("Ride the camel", "Bumpy, but quick!", { w: 4 }), risk("Explore a tomb", 50, "Treasure!", { c: 8 }, "Just dust.", { c: -2 })),
  E("tokyo", "Lights of Tokyo", "Where to?", risk("Game arcade", 50, "High score!", { c: 8 }, "Game over.", {}), sure("Noodle shop", "Slurp! Full power.", { d: 2 })),
  E("sydney", "Night at the shells", "The show starts soon.", sure("Watch", "Bravo!", { c: 4 }), risk("Go on stage", 40, "A star is born!", { fly: "goal" }, "Nice try.", { c: 2 })),
  E("rio", "Samba time", "The beat is calling.", sure("Join the band", "Boom-chaka!", { w: 3, d: 1 }), sure("Beach football", "Goal!", { c: 4 })),
  E("newyork", "The big city", "Taxi or show?", sure("Yellow taxi", "Keep the change!", { w: 6 }, 2), risk("Musical audition", 45, "You got the part!", { c: 8 }, "We will call you.", { c: 2 })),
  E("madrid", "Guitar plaza", "A player hands you a guitar.", sure("Play a tune", "Coins in the hat.", { c: 2 }), risk("Duel", 50, "Ole!", { c: 6 }, "A string snaps.", { c: -2 })),
  E("reykjavik", "Hot springs", "Steam everywhere.", sure("Soak", "Warm to the bones.", { d: 2 }), risk("Wait for the geyser", 50, "Whoosh!", { w: 6 }, "It was sleeping. So were you.", { z: true })),
  E("athens", "Marble temple", "An old riddle is on the wall.", risk("Answer it", 55, "Wise traveler!", { c: 6 }, "The wall stays silent.", {}), sure("Run the stairs", "Like the old games.", { w: 3 })),
  E("moscow", "Nesting dolls", "Open them?", risk("Open them all", 50, "A coin in every doll!", { c: 8 }, "The last one is empty.", {}), sure("Take the sleigh", "Snow helps.", { d: 2 })),
  E("dakar", "Drum beach", "A circle of drums.", sure("Drum along", "What a rhythm!", { c: 2, d: 1 }), sure("Fishing boat", "They drop you further on.", { w: 4 })),
  E("nairobi", "Safari camp", "Who do you follow?", sure("The giraffe", "Long legs!", { d: 2 }), risk("The lion", 40, "The pilot saw it all!", { fly: "goal" }, "Run!", { c: -2 })),
  E("capetown", "Table mountain", "Penguins on the beach.", sure("Cable car", "Down the other side!", { w: 6 }, 2), sure("Pose with the penguins", "They stand perfectly still.", { photo: true })),
  E("dubai", "Sky needle", "The lift goes very high.", risk("Jump with a glider", 50, "Perfect glide!", { fly: "goal" }, "Stuck in a palm.", { z: true }), sure("Gold market", "Shiny.", { c: 4 })),
  E("mumbai", "Spice market", "How hot?", sure("Mild", "Delicious.", { c: 2, d: 1 }), risk("Very hot", 50, "You run for water!", { w: 7 }, "You need to sit down.", { z: true })),
  E("kathmandu", "Mountain shrine", "The bells ring.", sure("Meditate", "Clear mind.", { d: 2 }), risk("Climb", 45, "Top of the world!", { c: 8 }, "Too much snow.", {})),
  E("baikal", "Frozen lake", "The ice looks thick.", risk("Skate across", 60, "What a glide!", { w: 6 }, "Splash!", { z: true }), sure("Log cabin", "Card games by the fire.", { c: 4 })),
  E("beijing", "The great wall", "It goes on forever.", sure("Walk the wall", "Step by step.", { w: 4 }), sure("Fly a kite", "Good wind.", { d: 2 })),
  E("bangkok", "Golden spires", "A river taxi is waiting.", sure("Take it", "Fast boat!", { d: 3 }, 2), sure("Street food", "The cook knows a driver.", { pass: true })),
  E("singapore", "Garden domes", "It is warm in here.", sure("Help the gardener", "She lends you her boat pass.", { pass: true }), risk("Water slide", 60, "Wheee!", { w: 5 }, "Closed today.", {})),
  E("manila", "Lantern bay", "Choose a lantern.", risk("The red one", 50, "Lucky red!", { c: 8 }, "It floats away.", { c: -2 }), sure("The blue one", "Calm light.", { d: 2 })),
  E("cairns", "Coral reef", "The water is clear.", risk("Dive deep", 50, "A sunken chest!", { c: 8 }, "Long swim back.", { z: true }), sure("Ride a turtle", "Faster than it looks.", { w: 3 })),
  E("perth", "Red desert", "A kangaroo hops by.", sure("Hop along", "Boing! Something fell out.", { w: 5, c: -2 }), sure("Star gazing", "So many stars.", { c: 2, d: 1 })),
  E("auckland", "Geyser park", "The ground is rumbling.", risk("Stand on it", 50, "Lift-off!", { fly: "goal" }, "Wet shoes.", { z: true }), sure("Feed the sheep", "Baa.", { c: 4 })),
  E("anchorage", "Northern lights", "The sky turns green.", sure("Sled dogs", "Mush!", { w: 5 }), sure("Watch all night", "Worth it.", { c: 6, z: true })),
  E("vancouver", "Totem forest", "It smells of cedar.", sure("Canoe trip", "Down the river.", { d: 2 }), sure("Maple syrup", "Sticky and sweet.", { c: 4 })),
  E("losangeles", "Movie hill", "They need an actor.", risk("Do the stunt", 50, "Cut! Perfect!", { c: 10 }, "Ouch.", { z: true }), sure("Be an extra", "You were great as a tree.", { photo: true })),
  E("honolulu", "Surf beach", "A big wave is coming.", risk("Surf it", 60, "What a ride!", { w: 7 }, "Wipe-out.", { z: true }), sure("Hula class", "Somebody takes your picture.", { photo: true })),
  E("mexico", "Step pyramid", "Tacos or steps?", sure("Tacos", "Power food.", { d: 2 }), risk("Race to the top", 50, "First!", { c: 8 }, "Too many steps. No prize.", {})),
  E("havana", "Classic cars", "The engine purrs.", sure("Drive", "Hold on to your hat!", { w: 7 }, 2), sure("Dance", "One, two, cha-cha-cha.", { c: 4 })),
  E("lima", "Llama terraces", "The llama stares.", sure("Pet it", "Friends!", { d: 2 }), risk("Race it", 50, "You win!", { w: 6 }, "It ate your lunch money.", { c: -2 })),
  E("buenosaires", "Tango street", "A hand reaches out.", risk("Tango!", 55, "Magnificent!", { c: 6, d: 1 }, "Sorry about your toes.", {}), sure("Watch and rest", "Lovely evening.", { d: 2 })),
].map((e) => [e.id, e]));

const ALL = new Map<string, Event>(); for (const [k, d] of Object.entries(DECK)) for (const e of d!) ALL.set(k + ":" + e.id, e); for (const e of Object.values(STORY)) ALL.set("place:" + e.id, e); for (const e of LOCAL) ALL.set(e.on + ":" + e.id, e);
export const eventOf = (id: string): Event => ALL.get(id)!;
export const EVENT_IDS = [...ALL.keys()];
