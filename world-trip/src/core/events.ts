import type { SpaceKind } from "./types.ts";

/* ---- Events as data. An event has 2-3 answers; an answer has one or more possible results. ---- */
/** t: tickets, b: extra spaces next roll, z: next roll uses one die, w: walk on now (minus = back), all: tickets for everyone else, take: tickets from the leader, fly: a free flight ("goal" = best next stop, "any" = random place) */
export interface Effect { t?: number; b?: number; z?: true; w?: number; all?: number; take?: number; fly?: "goal" | "any" }
export interface Outcome { p: number; text: string; fx: Effect }
export interface Answer { label: string; hint: string; cost: number; out: Outcome[] }
export interface Event { id: string; icon: string; title: string; text: string; answers: Answer[] }

const sure = (label: string, hint: string, text: string, fx: Effect, cost = 0): Answer => ({ label, hint, cost, out: [{ p: 1, text, fx }] });
/** p = chance of the first result, in percent */
const risk = (label: string, hint: string, p: number, good: string, a: Effect, bad: string, b: Effect, cost = 0): Answer => ({ label, hint, cost, out: [{ p: p / 100, text: good, fx: a }, { p: 1 - p / 100, text: bad, fx: b }] });
const E = (id: string, icon: string, title: string, text: string, ...answers: Answer[]): Event => ({ id, icon, title, text, answers });

/** One of these when you land on a space of that kind */
export const DECK: Partial<Record<SpaceKind, Event[]>> = {
  chance: [
    E("wind", "🪁", "Strong wind!", "Your map is flying away.", risk("Chase it", "60%: walk 4 · else back 2", 60, "Got it, and far ahead!", { w: 4 }, "It took you the wrong way.", { w: -2 }), sure("Let it go", "+1 ticket", "Someone gives you a spare ticket.", { t: 1 })),
    E("short", "🧭", "A shortcut?", "A sign points into the forest.", risk("Take it", "50%: walk 5 · else lose 1 ticket", 50, "It really was shorter!", { w: 5 }, "Lost for hours.", { t: -1 }), sure("Stay on the road", "Walk 2", "Steady steps.", { w: 2 })),
    E("wallet", "👛", "A lost wallet", "It lies on the road.", sure("Hand it in", "+1 ticket, next roll +2", "The owner thanks you.", { t: 1, b: 2 }), risk("Look for the owner", "50%: +3 tickets · else nothing", 50, "A big reward!", { t: 3 }, "Nobody around.", {})),
    E("race", "🏁", "Street race", "Runners wave you in.", risk("Run!", "55%: walk 6 · else 1 die next", 55, "You fly past them!", { w: 6 }, "Out of breath.", { z: true }), sure("Cheer", "+1 ticket", "The crowd likes you.", { t: 1 })),
    E("coin", "🪙", "Wishing well", "Throw in a ticket?", risk("Make a wish", "Costs 1 · 45%: free flight · else +1", 45, "Wish granted!", { fly: "goal" }, "Your ticket floats back.", { t: 1 }, 1), sure("Fish for luck", "Next roll +2", "You feel lucky.", { b: 2 })),
    E("van", "🚐", "Friendly van", "The driver opens the door.", sure("Hop in", "Walk 3", "Thanks for the lift!", { w: 3 }), sure("Mystery tour", "Lands anywhere", "Where are we?", { fly: "any" })),
    E("rain", "🌧️", "Sudden rain", "Dark clouds roll in.", sure("Wait it out", "+2 tickets, 1 die next", "Warm tea and two tickets.", { t: 2, z: true }), sure("Dance on", "Walk 2", "Splash, splash!", { w: 2 })),
    E("photo", "📸", "Photo contest", "Which picture do you send?", sure("The sunset", "+1 ticket", "A nice little prize.", { t: 1 }), risk("The odd selfie", "35%: +4 tickets · else nothing", 35, "First prize!", { t: 4 }, "The jury is confused.", {})),
    E("monkey", "🐒", "Cheeky monkey", "It is holding your bag.", sure("Trade a snack", "Costs 1 · next roll +4", "Deal! It shows you a path.", { b: 4 }, 1), risk("Grab the bag", "50%: +2 tickets · else lose 1", 50, "Quick hands!", { t: 2 }, "Quicker monkey.", { t: -1 })),
    E("luck", "🎡", "Lucky wheel", "Give it a spin?", risk("Big wheel", "40%: free flight · else back 3", 40, "Jackpot!", { fly: "goal" }, "Round and round...", { w: -3 }), sure("Small wheel", "+1 ticket", "A small win.", { t: 1 })),
  ],
  market: [
    E("bazaar", "🛍️", "Market day", "What will you buy?", sure("Fast shoes", "Costs 1 · walk 5 now", "Zoom!", { w: 5 }, 1), sure("Energy drink", "Costs 1 · next roll +6", "You can feel it.", { b: 6 }, 1), sure("Just look", "+1 ticket", "Free sample!", { t: 1 })),
    E("trader", "🧳", "Ticket trader", "Buy or sell?", risk("Surprise box", "Costs 1 · 60%: +4 · else empty", 60, "Full of tickets!", { t: 4 }, "Only confetti.", {}, 1), sure("Sell postcards", "+2 tickets, 1 die next", "Sold out!", { t: 2, z: true })),
    E("guide", "🗺️", "Guide for hire", "They know every road.", sure("Hire the guide", "Costs 2 · walk 8 now", "Follow me!", { w: 8 }, 2), sure("Ask for a tip", "Next roll +2", "Turn left at the tree.", { b: 2 })),
    E("deal", "✈️", "Last-minute deal", "One seat left.", sure("Best next stop", "Costs 2", "Up, up and away!", { fly: "goal" }, 2), sure("Mystery flight", "Free, lands anywhere", "Surprise!", { fly: "any" }), sure("No, thanks", "+1 ticket", "A voucher for you.", { t: 1 })),
  ],
  festival: [
    E("parade", "🎉", "Street parade", "Join in?", sure("Dance along", "Walk 4", "Left, right, spin!", { w: 4 }), sure("Throw confetti", "+3 for you, +1 for all others", "Everybody cheers!", { t: 3, all: 1 })),
    E("fire", "🎆", "Fireworks night", "Find a good spot.", sure("On the hill", "Next roll +5", "What a view of the road!", { b: 5 }), sure("By the stalls", "+2 tickets", "You win at the stalls.", { t: 2 })),
    E("contest", "🎤", "Song contest", "The stage is yours.", risk("Sing!", "50%: +5 tickets · else +1", 50, "Standing ovation!", { t: 5 }, "Polite applause.", { t: 1 }), sure("Challenge the leader", "Take 1 ticket from them", "You win the duet.", { take: 1 })),
  ],
  rest: [
    E("camp", "🏕️", "Camp site", "How will you rest?", sure("Sleep well", "Next roll +4", "Fresh legs.", { b: 4 }), sure("Tell stories", "+1 ticket, next roll +1", "Great evening.", { t: 1, b: 1 })),
    E("bench", "☕", "Cozy cafe", "Sit down for a while?", sure("Strong coffee", "Walk 3 now", "Wide awake!", { w: 3 }), sure("Warm cake", "+1 ticket", "A ticket under the plate.", { t: 1 }), sure("Long nap", "Next roll +4", "Zzz...", { b: 4 })),
    E("spa", "🛁", "Hot bath", "Ahh...", sure("Quick dip", "Next roll +3", "Relaxed.", { b: 3 }), risk("Stay all day", "50%: +3 tickets · else 1 die next", 50, "You meet a travel agent!", { t: 3 }, "Too relaxed to run.", { z: true })),
  ],
};

/** Every place has its own story */
export const STORY: Record<string, Event> = Object.fromEntries([
  E("start", "🎪", "Festival Island", "The band is warming up.", sure("Grab a snack", "+1 ticket", "Tasty!", { t: 1 }), sure("Stretch", "Next roll +3", "Ready to go.", { b: 3 })),
  E("paris", "🥐", "Cafe under the tower", "What is your plan?", sure("Paint a picture", "+2 tickets", "Sold on the spot.", { t: 2 }), risk("Race up the tower", "60%: next roll +6 · else 1 die", 60, "You can see your next road!", { b: 6 }, "So many stairs.", { z: true })),
  E("cairo", "🐪", "At the pyramids", "A camel looks at you.", sure("Ride the camel", "Walk 4", "Bumpy, but quick!", { w: 4 }), risk("Explore a tomb", "50%: +4 tickets · else lose 1", 50, "Treasure!", { t: 4 }, "Just dust.", { t: -1 })),
  E("tokyo", "🎏", "Lights of Tokyo", "Where to?", risk("Game arcade", "50%: +4 tickets · else nothing", 50, "High score!", { t: 4 }, "Game over.", {}), sure("Noodle shop", "Next roll +4", "Slurp! Full power.", { b: 4 })),
  E("sydney", "🎭", "Night at the shells", "The show starts soon.", sure("Watch", "+2 tickets", "Bravo!", { t: 2 }), risk("Go on stage", "40%: free flight · else +1", 40, "A star is born!", { fly: "goal" }, "Nice try.", { t: 1 })),
  E("rio", "🥁", "Samba time", "The beat is calling.", sure("Join the band", "Walk 3, next roll +1", "Boom-chaka!", { w: 3, b: 1 }), sure("Beach football", "+2 tickets", "Goal!", { t: 2 })),
  E("newyork", "🗽", "The big city", "Taxi or show?", sure("Yellow taxi", "Costs 1 · walk 6", "Keep the change!", { w: 6 }, 1), risk("Musical audition", "45%: +4 tickets · else +1", 45, "You got the part!", { t: 4 }, "We will call you.", { t: 1 })),
  E("madrid", "🎸", "Guitar plaza", "A player hands you a guitar.", sure("Play a tune", "+1 ticket", "Coins in the hat.", { t: 1 }), risk("Duel", "50%: +3 tickets · else lose 1", 50, "Ole!", { t: 3 }, "A string snaps.", { t: -1 })),
  E("reykjavik", "♨️", "Hot springs", "Steam everywhere.", sure("Soak", "Next roll +4", "Warm to the bones.", { b: 4 }), risk("Wait for the geyser", "50%: walk 6 · else 1 die next", 50, "Whoosh!", { w: 6 }, "It was sleeping. So were you.", { z: true })),
  E("athens", "🏛️", "Marble temple", "An old riddle is on the wall.", risk("Answer it", "55%: +3 tickets · else nothing", 55, "Wise traveler!", { t: 3 }, "The wall stays silent.", {}), sure("Run the stairs", "Walk 3", "Like the old games.", { w: 3 })),
  E("moscow", "🪆", "Nesting dolls", "Open them?", risk("Open them all", "50%: +4 tickets · else empty", 50, "A ticket in every doll!", { t: 4 }, "The last one is empty.", {}), sure("Take the sleigh", "Next roll +4", "Snow helps.", { b: 4 })),
  E("dakar", "🪘", "Drum beach", "A circle of drums.", sure("Drum along", "+1 ticket, next roll +2", "What a rhythm!", { t: 1, b: 2 }), sure("Fishing boat", "Walk 4", "They drop you further on.", { w: 4 })),
  E("nairobi", "🦒", "Safari camp", "Who do you follow?", sure("The giraffe", "Next roll +4", "Long legs!", { b: 4 }), risk("The lion", "40%: free flight · else lose 1 ticket", 40, "The pilot saw it all!", { fly: "goal" }, "Run!", { t: -1 })),
  E("capetown", "🐧", "Table mountain", "Penguins on the beach.", sure("Cable car", "Costs 1 · walk 6", "Down the other side!", { w: 6 }, 1), sure("Penguin photos", "+2 tickets", "Everybody wants a copy.", { t: 2 })),
  E("dubai", "🏙️", "Sky needle", "The lift goes very high.", risk("Jump with a glider", "50%: free flight · else 1 die next", 50, "Perfect glide!", { fly: "goal" }, "Stuck in a palm.", { z: true }), sure("Gold market", "+2 tickets", "Shiny.", { t: 2 })),
  E("mumbai", "🌶️", "Spice market", "How hot?", sure("Mild", "+1 ticket, next roll +1", "Delicious.", { t: 1, b: 1 }), risk("Very hot", "50%: walk 7 · else 1 die next", 50, "You run for water!", { w: 7 }, "You need to sit down.", { z: true })),
  E("kathmandu", "🏔️", "Mountain shrine", "The bells ring.", sure("Meditate", "Next roll +5", "Clear mind.", { b: 5 }), risk("Climb", "45%: +4 tickets · else nothing", 45, "Top of the world!", { t: 4 }, "Too much snow.", {})),
  E("baikal", "🧊", "Frozen lake", "The ice looks thick.", risk("Skate across", "60%: walk 6 · else 1 die next", 60, "What a glide!", { w: 6 }, "Splash!", { z: true }), sure("Log cabin", "+2 tickets", "Card games by the fire.", { t: 2 })),
  E("beijing", "🏯", "The great wall", "It goes on forever.", sure("Walk the wall", "Walk 4", "Step by step.", { w: 4 }), sure("Fly a kite", "Next roll +4", "Good wind.", { b: 4 })),
  E("bangkok", "🛕", "Golden spires", "A river taxi is waiting.", sure("Take it", "Costs 1 · next roll +7", "Fast boat!", { b: 7 }, 1), sure("Street food", "+2 tickets", "You win an eating contest.", { t: 2 })),
  E("singapore", "🌴", "Garden domes", "It is warm in here.", sure("Rare orchid", "+2 tickets", "A lovely find.", { t: 2 }), risk("Water slide", "60%: walk 5 · else nothing", 60, "Wheee!", { w: 5 }, "Closed today.", {})),
  E("manila", "🏮", "Lantern bay", "Choose a lantern.", risk("The red one", "50%: +4 tickets · else lose 1", 50, "Lucky red!", { t: 4 }, "It floats away.", { t: -1 }), sure("The blue one", "Next roll +3", "Calm light.", { b: 3 })),
  E("cairns", "🐠", "Coral reef", "The water is clear.", risk("Dive deep", "50%: +4 tickets · else 1 die next", 50, "A sunken chest!", { t: 4 }, "Long swim back.", { z: true }), sure("Ride a turtle", "Walk 3", "Faster than it looks.", { w: 3 })),
  E("perth", "🦘", "Red desert", "A kangaroo hops by.", sure("Hop along", "Walk 5, lose 1 ticket", "Boing! Something fell out.", { w: 5, t: -1 }), sure("Star gazing", "+1 ticket, next roll +2", "So many stars.", { t: 1, b: 2 })),
  E("auckland", "🥝", "Geyser park", "The ground is rumbling.", risk("Stand on it", "50%: free flight · else 1 die next", 50, "Lift-off!", { fly: "goal" }, "Wet shoes.", { z: true }), sure("Feed the sheep", "+2 tickets", "Baa.", { t: 2 })),
  E("anchorage", "🌌", "Northern lights", "The sky turns green.", sure("Sled dogs", "Walk 5", "Mush!", { w: 5 }), sure("Watch all night", "+3 tickets, 1 die next", "Worth it.", { t: 3, z: true })),
  E("vancouver", "🌲", "Totem forest", "It smells of cedar.", sure("Canoe trip", "Next roll +4", "Down the river.", { b: 4 }), sure("Maple syrup", "+2 tickets", "Sticky and sweet.", { t: 2 })),
  E("losangeles", "🎬", "Movie hill", "They need an actor.", risk("Do the stunt", "50%: +5 tickets · else 1 die next", 50, "Cut! Perfect!", { t: 5 }, "Ouch.", { z: true }), sure("Be an extra", "+1 ticket, next roll +1", "You were great as a tree.", { t: 1, b: 1 })),
  E("honolulu", "🏄", "Surf beach", "A big wave is coming.", risk("Surf it", "60%: walk 7 · else 1 die next", 60, "Cowabunga!", { w: 7 }, "Wipe-out.", { z: true }), sure("Hula class", "+2 tickets", "Smooth moves.", { t: 2 })),
  E("mexico", "🌮", "Step pyramid", "Tacos or steps?", sure("Tacos", "Next roll +4", "Power food.", { b: 4 }), risk("Race to the top", "50%: +4 tickets · else nothing", 50, "First!", { t: 4 }, "Second. No prize.", {})),
  E("havana", "🚗", "Classic cars", "The engine purrs.", sure("Drive", "Costs 1 · walk 7", "Hold on to your hat!", { w: 7 }, 1), sure("Dance", "+2 tickets", "One, two, cha-cha-cha.", { t: 2 })),
  E("lima", "🦙", "Llama terraces", "The llama stares.", sure("Pet it", "Next roll +3", "Friends!", { b: 3 }), risk("Race it", "50%: walk 6 · else lose 1 ticket", 50, "You win!", { w: 6 }, "It ate a ticket.", { t: -1 })),
  E("buenosaires", "💃", "Tango street", "A hand reaches out.", risk("Tango!", "55%: +3 tickets, next +2 · else nothing", 55, "Magnificent!", { t: 3, b: 2 }, "Sorry about your toes.", {}), sure("Watch and rest", "Next roll +3", "Lovely evening.", { b: 3 })),
].map((e) => [e.id, e]));

const ALL = new Map<string, Event>(); for (const [k, d] of Object.entries(DECK)) for (const e of d!) ALL.set(k + ":" + e.id, e); for (const e of Object.values(STORY)) ALL.set("place:" + e.id, e);
export const eventOf = (id: string): Event => ALL.get(id)!;
export const EVENT_IDS = [...ALL.keys()];
