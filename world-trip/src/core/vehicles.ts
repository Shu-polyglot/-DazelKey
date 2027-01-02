import type { Mode, Vehicle } from "./types.ts";
/** Vehicle cards. Sold in shops, given at stations and at START. Playing one is free: the price is paid in the shop. */
export const VEHICLE: Record<Vehicle, { name: string; note: string; price: number; mode: Mode; /** steps to choose from; one = fixed */ steps?: number[]; /** drawn by lot, from .. to */ lot?: [number, number] }> = {
  train: { name: "Express train", note: "Move 4 to 6. Drawn by lot, every number is equally likely.", price: 5, mode: "train", lot: [4, 6] },
  balloon: { name: "Hot-air balloon", note: "Move 3 to 8. Drawn by lot, every number is equally likely.", price: 5, mode: "balloon", lot: [3, 8] },
  taxi: { name: "Taxi", note: "Move 1, 2 or 3. You choose.", price: 10, mode: "taxi", steps: [1, 2, 3] },
  heli: { name: "Helicopter", note: "Move exactly 8.", price: 10, mode: "heli", steps: [8] },
  plane: { name: "Charter plane", note: "Fly to any airport.", price: 10, mode: "plane" },
  coach: { name: "Golden ticket", note: "Straight to a hot spot of your choice.", price: 20, mode: "bus" },
};
export const VEHICLES = Object.keys(VEHICLE) as Vehicle[];
/** The golden ticket is ultra rare. (It was the star coach before, and keeps that id so that saved trips go on.) All others are equally likely. */
export const COMMON = VEHICLES.filter((v) => v !== "coach"), isGold = (c: unknown) => c === "coach";
/** How often a card that is given away is the golden ticket, and how often a shop has one */
export const GOLD_GIFT = 0.04, GOLD_SHOP = 0.08;
export const isVehicle = (c: unknown): c is Vehicle => typeof c === "string" && c in VEHICLE;
