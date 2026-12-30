import type { Mode, SpaceKind } from "../core/types.ts";

/* The color code of the whole game, used by the board, the map lines and the buttons. See DESIGN_BRIEF.md */
export const FONT = '"Grandstander Variable",sans-serif', INK = "#2b2350";
export const KIND: Record<SpaceKind, { label: string; color: string; dark: string; ink: string }> = {
  start: { label: "START", color: "#ff5f8f", dark: "#c93263", ink: "#ffffff" }, city: { label: "STAMP", color: "#ff8a1f", dark: "#c55f00", ink: "#ffffff" }, stop: { label: "PLACE", color: "#4a5b8c", dark: "#2f3c66", ink: "#ffffff" },
  bonus: { label: "COINS", color: "#ffc72e", dark: "#c98a00", ink: "#4b2f00" }, chance: { label: "CHANCE", color: "#8a5cf0", dark: "#5f34c4", ink: "#ffffff" }, market: { label: "MARKET", color: "#1f9d63", dark: "#0f6f42", ink: "#ffffff" },
  rest: { label: "REST", color: "#2f7fe0", dark: "#1a56a8", ink: "#ffffff" }, festival: { label: "PARTY", color: "#f4513b", dark: "#b5301d", ink: "#ffffff" },
};
export const MODE: Record<Mode, { color: string; dark: string }> = { bus: { color: "#f08a1c", dark: "#a95700" }, train: { color: "#2f6fd6", dark: "#1b478f" }, ferry: { color: "#0c97a3", dark: "#066069" }, balloon: { color: "#c13fc4", dark: "#84208a" }, plane: { color: "#e23d3d", dark: "#9c1f1f" } };
export const BRANCH = ["#e8356d", "#1f6ff0", "#0b8f5a", "#d97800", "#7a3fe0", "#0089a8"];

/** Icon paths in a 24x24 box. The same shapes are used on tiles (canvas) and in buttons (SVG). */
export const GLYPH = {
  coin: "M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zm0 3a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zm-1.3 2.5v8h2.6v-8z",
  chance: "M12 2.5c-3.7 0-6 2.2-6.2 5.4h3.5c.1-1.5 1.1-2.4 2.7-2.4 1.5 0 2.5.8 2.5 2 0 1.1-.6 1.7-1.9 2.5-1.7 1-2.5 2.2-2.5 4.2v.8h3.4v-.7c0-1.1.5-1.7 1.9-2.5 1.7-1 2.7-2.4 2.7-4.4 0-3-2.4-4.9-6.1-4.9zM11.8 17a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z",
  market: "M4 3h16l2 6c0 1.5-1 2.7-2.4 2.9V21H4.4v-9.1C3 11.7 2 10.5 2 9zm3 10v5h4v-5zm6.5 0v8H17v-8z",
  rest: "M14.5 2.8A9.5 9.5 0 1 0 21.4 15 8 8 0 0 1 14.5 2.8z",
  festival: "M12 1.5l1.6 5.3 4.6-3.1-2 5.2 5.5.5-4.9 2.6 4.9 2.6-5.5.5 2 5.2-4.6-3.1L12 22.5l-1.6-5.3-4.6 3.1 2-5.2-5.5-.5L7.2 12 2.3 9.4l5.5-.5-2-5.2 4.6 3.1z",
  start: "M5 2h2.5v20H5zM8.5 3L21 7.5 8.5 12z",
  city: "M5 18.5h14V22H5zM4.5 13.5h15v3.5h-15zM12 2a4 4 0 0 0-4 4c0 2.8 2 3.5 1.5 6.5h5C14 9.5 16 8.8 16 6a4 4 0 0 0-4-4z",
  stop: "M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 4.3a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4z",
  die: "M6 2h12a4 4 0 0 1 4 4v12a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V6a4 4 0 0 1 4-4zM5.8 7.5a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0zM10.3 12a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0zM14.8 16.5a1.7 1.7 0 1 0 3.4 0 1.7 1.7 0 1 0-3.4 0z",
  camera: "M8.5 4L7 6.5H3.5A1.5 1.5 0 0 0 2 8v10.5A1.5 1.5 0 0 0 3.5 20h17a1.5 1.5 0 0 0 1.5-1.5V8a1.5 1.5 0 0 0-1.5-1.5H17L15.5 4zM12 8.7a4.3 4.3 0 1 1 0 8.6 4.3 4.3 0 0 1 0-8.6zm0 2.3a2 2 0 1 0 0 4 2 2 0 0 0 0-4z",
  bus: "M5 3h14a2 2 0 0 1 2 2v12a2 2 0 0 1-1.5 1.9V21h-3v-2h-9v2h-3v-2.1A2 2 0 0 1 3 17V5a2 2 0 0 1 2-2zm.5 3v6h13V6zM7 14a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm10 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z",
  train: "M8 2h8a4 4 0 0 1 4 4v9a3 3 0 0 1-2.6 3L20 22h-3l-2.2-3.5H9.2L7 22H4l2.6-4A3 3 0 0 1 4 15V6a4 4 0 0 1 4-4zM7 6v5h10V6zm1.5 7a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm7 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z",
  ferry: "M10 2h4v3h3.5v5L21 11.5 19 18c-1.2 0-2-.8-3.5-.8s-2 .8-3.5.8-2-.8-3.5-.8S6.2 18 5 18l-2-6.5L6.5 10V5H10zM8.7 7.2v1.9L12 7.8l3.3 1.3V7.2zM3 19.8c2 0 2.5-.8 4.5-.8s2.5.8 4.5.8 2.5-.8 4.5-.8 2.5.8 4.5.8V22c-2 0-2.5-.8-4.5-.8S14 22 12 22s-2.5-.8-4.5-.8S5 22 3 22z",
  balloon: "M12 1.5A7.5 7.5 0 0 0 4.5 9c0 3.5 3 6 4.5 8h6c1.5-2 4.5-4.5 4.5-8A7.5 7.5 0 0 0 12 1.5zM12 4c1.5 1.2 2 3 2 5s-.6 4-1.3 5.5h-1.4C10.6 13 10 11 10 9s.5-3.8 2-5zM9 18.5h6V21a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 9 21z",
  plane: "M22 12c0-1-.9-1.7-2-1.7h-5L9.5 3H7.3l2.5 7.3H5.2L3.5 8H2l1 4-1 4h1.5l1.7-2.3h4.6L7.3 21h2.2l5.5-7.3h5c1.1 0 2-.7 2-1.7z",
  hot: "M12.5 1.5C13 6 18.5 8 18.5 14.2A6.7 6.7 0 0 1 12 21.5a6.7 6.7 0 0 1-6.5-7.3c0-3 1.7-4.7 2.7-6.7 1 .8 1.6 1.8 1.8 3C11.8 8.5 12.8 5 12.5 1.5z",
  walk: "M13.5 1.5a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM10.5 7L6 9.5V14h2.4v-3.2l1.7-.8L8.5 16 5 21l2 1.5 4-5.5.8-2.5 2.7 2.8V22.5H17V16l-3-3.3.7-3C16 11.2 17.5 12 19.5 12V9.6c-1.7 0-3-.8-4-2.1C14.5 6.3 13 5.7 10.5 7z",
  card: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm4 5l-2.5 2 1.3 1.8 1.2-.9V17h2.5V7z",
  pass: "M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zm5.5 2.5v2h2v-2zm0 5v2h2v-2zm5 -4v5h4v-5z",
  tired: "M4 4h9v2.5L7.5 13H13v3H3.5v-2.5L9 7H4zM14.5 11H21v2l-3.5 4.5H21V20h-7v-2l3.5-4.5h-3z",
  all: "M8 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8.5 1a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8 12.5c-3.5 0-6 2-6 5V20h12v-2.5c0-3-2.5-5-6-5zm8.5 0c-.6 0-1.2.1-1.7.3 1 1.2 1.7 2.8 1.7 4.7V20H22v-2.5c0-3-2-5-5.5-5z",
} as const;
export type Glyph = keyof typeof GLYPH;

/** The top of a tile: icon plus one word */
export function drawFace(kind: SpaceKind, size = 256) {
  const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d")!, k = KIND[kind]; g.scale(size / 256, size / 256); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256); g.fillStyle = k.color; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
  g.fillStyle = k.ink; g.save(); g.translate(128, 100); g.scale(5, 5); g.translate(-12, -12); g.fill(new Path2D(GLYPH[kind === "bonus" ? "coin" : kind]), "evenodd"); g.restore();
  g.font = `900 ${k.label.length > 5 ? 40 : 46}px ${FONT}`; g.textAlign = "center"; g.fillText(k.label, 128, 208); return c;
}
