/* What can happen on a surprise space. All are equally likely, and the list is shown in the help. */
export type SurpriseId = "wallet" | "show" | "parade" | "treat" | "round" | "rain" | "repair" | "parcel" | "ticket" | "swap" | "wind" | "shortcut" | "shoes" | "blister" | "rumour";
export const SURPRISES: { id: SurpriseId; title: string; text: string; good: boolean }[] = [
  { id: "wallet", title: "A lost wallet", text: "You bring it back and get 5 coins as a thank-you.", good: true },
  { id: "show", title: "Street show", text: "You join in and the hat fills up: 8 coins.", good: true },
  { id: "parade", title: "Parade in town", text: "Sweets for all! Every traveler gets 3 coins.", good: true },
  { id: "treat", title: "It's your birthday", text: "Every other traveler gives you {n} coins.", good: true },
  { id: "round", title: "Snacks are on you", text: "You give every other traveler {n} coins.", good: false },
  { id: "rain", title: "Sudden rain", text: "You need an umbrella: 3 coins.", good: false },
  { id: "repair", title: "A broken suitcase", text: "The repair takes 5 coins.", good: false },
  { id: "parcel", title: "A parcel from home", text: "Inside is a vehicle card.", good: true },
  { id: "ticket", title: "Free film", text: "Your next souvenir photo costs nothing.", good: true },
  { id: "swap", title: "Mixed-up tours", text: "You trade places with another traveler.", good: true },
  { id: "wind", title: "Wrong gate", text: "You board a plane to a random airport.", good: true },
  { id: "shortcut", title: "A shortcut", text: "Walk 3 more spaces.", good: true },
  { id: "shoes", title: "New shoes", text: "All your face-down cards become 3s.", good: true },
  { id: "blister", title: "A blister", text: "All your face-down cards become 1s.", good: false },
  { id: "rumour", title: "A new rumour", text: "One hot spot moves to another country.", good: true },
];
export const surpriseOf = (id: SurpriseId) => SURPRISES.find((s) => s.id === id)!;
