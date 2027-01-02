import { t } from "../i18n.ts";
import type { Mode, SpaceKind } from "../core/types.ts";

/* The color code of the whole game, used by the board, the map lines and the buttons. See DESIGN_BRIEF.md */
export const FONT = '"Mochiy Pop One","Noto Sans JP Variable",sans-serif', INK = "#1B3439";
export const KIND: Record<SpaceKind, { label: string; color: string; dark: string; ink: string; icon: Glyph }> = {
  start: { label: "START", color: "#C8553A", dark: "#8f4f34", ink: "#ffffff", icon: "start" }, country: { label: "COUNTRY", color: "#DACDA6", dark: "#8d8262", ink: "#6b6046", icon: "camera" },
  airport: { label: "AIRPORT", color: "#C8372D", dark: "#9c1f1f", ink: "#ffffff", icon: "plane" }, seaport: { label: "SEAPORT", color: "#1E8890", dark: "#14545b", ink: "#ffffff", icon: "ferry" },
  job: { label: "ODD JOB", color: "#B9713A", dark: "#5d3f2c", ink: "#ffffff", icon: "coin" }, surprise: { label: "SURPRISE", color: "#7257A6", dark: "#5f34c4", ink: "#ffffff", icon: "chance" }, shop: { label: "SHOP", color: "#548C43", dark: "#3c613a", ink: "#ffffff", icon: "market" },
  train: { label: "TRAIN", color: "#1D3F47", dark: "#12191a", ink: "#ffffff", icon: "train" }, duel: { label: "1 VS ALL", color: "#A8324F", dark: "#79271f", ink: "#ffffff", icon: "ranks" },
  plain: { label: "ORDINARY", color: "#DACDA6", dark: "#8d8262", ink: "#6b6046", icon: "walk" },
};
export const MODE: Record<Mode, { color: string; dark: string }> = { bus: { color: "#FFB52E", dark: "#8f5f1c" }, train: { color: "#355F8C", dark: "#1D3A5A" }, ferry: { color: "#2d8791", dark: "#206e77" }, balloon: { color: "#e25346", dark: "#6c3d39" }, plane: { color: "#E8453C", dark: "#73302a" }, taxi: { color: "#FFC22E", dark: "#7a4f18" }, heli: { color: "#4e8a49", dark: "#3c613a" } };
export const BRANCH = ["#D9402F", "#1F8F98", "#6A8F3C", "#E08A1E", "#7C5FB5", "#8A5530"];

/** Icon paths in a 24x24 box. The same shapes are used on tiles (canvas) and in buttons (SVG). */
export const GLYPH = {
  food: "M4 2h2v7h1V2h2v7h1V2h2v8a3.500 3.500 0 0 1-2.500 3.300V22h-3v-8.700A3.500 3.500 0 0 1 4 10zM15 2c3 0 5 3 5 7 0 2.500-1 4.200-2.500 4.900V22h-3V2z",
  talk: "M4 3h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-8l-5 4.5V17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM7 7.500v2h10v-2zM7 11v2h7v-2z",
  bag: "M8 6a4 4 0 0 1 8 0h3a2 2 0 0 1 2 2v11a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a2 2 0 0 1 2-2zM10 6h4a2 2 0 0 0-4 0zM7 12v5h10v-5z",
  quest: "M5 2h14v20l-3.5-2-3.5 2-3.5-2L5 22zM8 6.500v2h8v-2zM8 11v2h8v-2z",
  star: "M12 1.800l3 6.6 7.2.8-5.4 4.9 1.5 7.100L12 17.600l-6.3 3.6 1.5-7.100L1.8 9.2 9 8.400z",
  umbrella: "M12 2a10 10 0 0 1 10 10H13.200v6.500a3.2 3.2 0 0 1-6.4 0h2a1.2 1.2 0 0 0 2.4 0V12H2A10 10 0 0 1 12 2z",
  snack: "M12 7c1-3 3-4.5 5-4.5-.2 2-1.4 3.6-3 4.3 4-.6 7 1.8 7 6 0 4.5-3 9.2-6 9.2-1.2 0-2-.6-3-.6s-1.8.6-3 .6c-3 0-6-4.7-6-9.2 0-4.2 3.5-7 9-5.800z",
  gift: "M3 8h18v4H3zM4.5 13.500H11V22H4.500zM13 13.500h6.500V22H13zM12 7.500C8 8 6 6.5 6 4.8 6 2 10.5 2 12 5.5 13.5 2 18 2 18 4.800c0 1.7-2 3.2-6 2.700z",
  chart: "M8.5 3L2 5.500V21l6.5-2.5 7 2.500L22 18.500V3l-6.5 2.500zm.8 2.600l5.4 1.900v11l-5.4-1.900z",
  pen: "M3 17.2V21h3.8L17.9 9.9l-3.8-3.8zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8L19 8.9z",
  undo: "M9 4v4h5a6 6 0 0 1 0 12H7v-3h7a3 3 0 0 0 0-6H9v4L2.5 9.500z",
  dice: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 6.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2zM16 14.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2zM12 10.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2z",
  turn: "M12 4a8 8 0 0 1 7.4 5H22l-3.8 5L14.4 9h2.7A5.6 5.6 0 1 0 17.5 13.500h2.300A8 8 0 1 1 12 4z",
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
  taxi: "M8.5 2.500h7V5H17l2.2 5.200A3 3 0 0 1 21.500 13v5.500H20V21h-3.500v-2.500h-9V21H4v-2.500H2.500V13a3 3 0 0 1 2.300-2.800L7 5h1.500zM8.500 7L7.200 10h9.600L15.500 7zM6.500 13a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zm11 0a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z",
  heli: "M2 3h20v2h-9v2.500a7 7 0 0 1 7 7V17H9.500a5 5 0 0 1-4.700-3.500L2 12.500V8h2l1.500 2.500L11 7.500V5H2zM13.500 10v4H18a4.500 4.500 0 0 0-4.500-4zM7 19h13v2H7z",
  coach: "M12 1l1.300 2.700 3 .4-2.200 2 .6 3L12 7.700 9.300 9.100l.6-3-2.200-2 3-.4zM4 11h16a2 2 0 0 1 2 2v6h-2v2.500h-3V19H7v2.500H4V19H2v-6a2 2 0 0 1 2-2zm1 2v3h14v-3z",
  plane: "M22 12c0-1-.9-1.7-2-1.7h-5L9.5 3H7.3l2.5 7.3H5.2L3.5 8H2l1 4-1 4h1.5l1.7-2.3h4.6L7.3 21h2.2l5.5-7.3h5c1.1 0 2-.7 2-1.7z",
  hot: "M12.5 1.5C13 6 18.5 8 18.5 14.2A6.7 6.7 0 0 1 12 21.5a6.7 6.7 0 0 1-6.5-7.3c0-3 1.7-4.7 2.7-6.7 1 .8 1.6 1.8 1.8 3C11.8 8.5 12.8 5 12.5 1.5z",
  double: "M3 9h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zm1.2 4.2a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0zm4.6 4.6a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0zM11 2h10a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-4v-4a4 4 0 0 0-4-4H9V4a2 2 0 0 1 2-2z",
  chest: "M6 4h12a4 4 0 0 1 4 4v3h-7.5V9.5h-5V11H2V8a4 4 0 0 1 4-4zM2 13h7.5v2.5h5V13H22v7H2z",
  box: "M7.5 2c2 0 3.5 1.7 4.5 3.5C13 3.7 14.5 2 16.5 2 19 2 20 5 18.5 7H22v4.500h-8.700V7h-2.600v4.500H2V7h3.500C4 5 5 2 7.5 2zM3.5 13.500h7.200V22H3.500zm9.8 0h7.200V22h-7.200z",
  pickpocket: "M12 3c5 0 8 1.5 11 4-.5 6-3.5 9-6.5 9-2 0-3-1.5-4.5-1.500S9.5 16 7.5 16C4.5 16 1.5 13 1 7c3-2.5 6-4 11-4zM5 8.500c.5 2 1.7 3 3.5 3s2.5-1 2.5-1.500C9.5 8.5 7 8 5 8.500zm14 0c-2-.5-4.5 0-6 1.5 0 .5.7 1.5 2.5 1.500s3-1 3.5-3zM8 18h8v3H8z",
  swap: "M8 2v4h13v4H8v4L1 8zM16 10.500v0V12l7 5.5-7 5.500v-3.700H3v-4h13z",
  freeze: "M10.7 1.500h2.600v3l2-1.5 1.3 1.9-3.3 2.500v2.400l2.1-1.2.5-4.1 2.3.3-.3 2.5 2.6-1.5 1.3 2.2-2.6 1.5 2.3 1-.9 2.1-3.8-1.6-2.1 1.2 2.1 1.2 3.8-1.6.9 2.1-2.3 1 2.6 1.5-1.3 2.2-2.6-1.5.3 2.5-2.3.3-.5-4.1-2.1-1.200v2.400l3.3 2.5-1.3 1.9-2-1.500v3h-2.600v-3l-2 1.5-1.3-1.9 3.3-2.500v-2.400l-2.1 1.2-.5 4.1-2.3-.3.3-2.5-2.6 1.5-1.3-2.2 2.6-1.5-2.3-1 .9-2.1 3.8 1.6 2.1-1.2-2.1-1.2-3.8 1.6-.9-2.1 2.3-1-2.6-1.5 1.3-2.2 2.6 1.5-.3-2.5 2.3-.3.5 4.1 2.1 1.200V7.400L7.4 4.9 8.7 3l2 1.500z",
  bomb: "M10 7a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15zM6 13a4 4 0 0 1 3.5-3.500V11.500A2.2 2.2 0 0 0 8 13zM14 5l3 3-1.5 1.5-3-3zM16.5 5.500C17 3.5 18.5 2.5 20.5 2.500v2c-1 0-1.8.5-2 1.500zM21 6.500h2.500v2H21zM22 1l1.3 1.3-1.3 1.400z",
  ranks: "M3 13h5v8H3zM9.5 5h5v16h-5zM16 9.500h5V21h-5z", smile: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM8.5 7.500a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.400zm7 0a1.7 1.7 0 1 1 0 3.4 1.7 1.7 0 0 1 0-3.400zM6.5 13.500h11a5.6 5.6 0 0 1-11 0z", game: "M7 6h10a6 6 0 0 1 6 6c0 4-1.5 7-4 7-2 0-2.8-2.5-4-2.500H9C7.8 16.5 7 19 5 19c-2.5 0-4-3-4-7a6 6 0 0 1 6-6zM6.5 8.500v2h-2v2h2v2h2v-2h2v-2h-2v-2zm9 .3a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.800zm3 2.600a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.800z",
  walk: "M13.5 1.5a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM10.5 7L6 9.5V14h2.4v-3.2l1.7-.8L8.5 16 5 21l2 1.5 4-5.5.8-2.5 2.7 2.8V22.5H17V16l-3-3.3.7-3C16 11.2 17.5 12 19.5 12V9.6c-1.7 0-3-.8-4-2.1C14.5 6.3 13 5.7 10.5 7z",
  card: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm4 5l-2.5 2 1.3 1.8 1.2-.9V17h2.5V7z",
  pass: "M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zm5.5 2.5v2h2v-2zm0 5v2h2v-2zm5 -4v5h4v-5z",
  tired: "M4 4h9v2.5L7.5 13H13v3H3.5v-2.5L9 7H4zM14.5 11H21v2l-3.5 4.5H21V20h-7v-2l3.5-4.5h-3z",
  all: "M8 4a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm8.5 1a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM8 12.5c-3.5 0-6 2-6 5V20h12v-2.5c0-3-2.5-5-6-5zm8.5 0c-.6 0-1.2.1-1.7.3 1 1.2 1.7 2.8 1.7 4.7V20H22v-2.5c0-3-2-5-5.5-5z",
  person: "M12 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM2.5 22c0-5.500 4-8.500 9.500-8.500s9.500 3 9.500 8.500z",
  robot: "M11 1.500h2V5h5a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h5zM8 9.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM16 9.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8.500 15.500h7v2h-7zM0 10h2v5H0zM22 10h2v5h-2z",
  sound: "M2 8.500h4.500L13 3v18l-6.500-5.500H2zM15.500 7.500a6 6 0 0 1 0 9zM17.500 3.500a10 10 0 0 1 0 17v-2.600a7.800 7.800 0 0 0 0-11.800z",
  mute: "M2 8.500h4.500L13 3v18l-6.500-5.500H2zM15 9.600L16.600 8l2.400 2.400L21.400 8 23 9.600 20.600 12l2.400 2.400-1.600 1.600-2.400-2.400-2.400 2.400-1.600-1.600 2.400-2.400z",
  home: "M12 2.500L1.500 12H5v9h5v-6h4v6h5v-9h3.500z",
  play: "M6 3l15 9-15 9z",
  phone: "M7 1.500h10a2 2 0 0 1 2 2v17a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-17a2 2 0 0 1 2-2zM7 4.500v13h10v-13zM11 19h2v1.500h-2z",
  cross: "M5.500 3L12 9.500 18.500 3 21 5.500 14.500 12l6.500 6.500-2.500 2.500L12 14.500 5.500 21 3 18.500 9.500 12 3 5.500z",
} as const;
export type Glyph = keyof typeof GLYPH;

/** One against all the others */
const versus = (g: CanvasRenderingContext2D, y: number, px: number) => { g.textAlign = "center"; g.textBaseline = "middle"; g.font = `400 ${px * 1.15}px ${FONT}`; g.fillText("VS", 128, y); };
/** The top of a space: its icon on its own colour, with a white rim, to be read from far away */
/** The face of a disc. A country is an ordinary space, so its disc is plain; hot = it is a hot spot now. */
export function drawStep(kind: SpaceKind, size = 128, c = document.createElement("canvas"), hot = false) {
  c.width = c.height = size; const g = c.getContext("2d")!, k = hot ? { ...KIND[kind], color: "#F08A1D", ink: "#ffffff", icon: "camera" as const } : KIND[kind], plain = kind === "plain" || (kind === "country" && !hot); g.scale(size / 256, size / 256); g.fillStyle = "#FFFCF2"; g.fillRect(0, 0, 256, 256); g.fillStyle = k.color; g.beginPath(); g.arc(128, 128, 106, 0, 7); g.fill();
  // pressed into the disc: a dark upper edge, a bright lower one, a soft light on top
  for (const [w, s, a, b] of [[9, "rgba(40,20,10,.34)", Math.PI * 0.95, Math.PI * 2.05], [7, "rgba(255,255,255,.55)", 0.05, Math.PI * 0.95]] as [number, string, number, number][]) { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); g.arc(128, 128, 103, a, b); g.stroke(); } const lit = g.createRadialGradient(92, 82, 6, 110, 110, 120); lit.addColorStop(0, "rgba(255,255,255,.34)"); lit.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = lit; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.fill(); if (plain) return c; if (kind !== "duel") { g.save(); g.translate(130, 135); g.scale(7.2, 7.2); g.translate(-12, -12); g.fillStyle = "rgba(30,20,10,.3)"; g.fill(new Path2D(GLYPH[k.icon]), "evenodd"); g.restore(); }
  g.fillStyle = k.ink; if (kind === "duel") { versus(g, 134, 82); return c; } g.translate(128, 128); g.scale(7.2, 7.2); g.translate(-12, -12); g.fill(new Path2D(GLYPH[k.icon]), "evenodd"); return c;
}

/** The same with one word, for the guide */
export function drawFace(kind: SpaceKind, size = 256, c = document.createElement("canvas")) {
  c.width = c.height = size; const g = c.getContext("2d")!, k = KIND[kind], label = t(k.label); g.scale(size / 256, size / 256); g.fillStyle = "#ffffff"; g.fillRect(0, 0, 256, 256); g.fillStyle = k.color; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
  g.fillStyle = k.ink; if (kind === "duel") { versus(g, 128, 84); return c; } g.save(); g.translate(128, 100); g.scale(5, 5); g.translate(-12, -12); g.fill(new Path2D(GLYPH[k.icon]), "evenodd"); g.restore();
  let px = 44; g.textAlign = "center"; do g.font = `400 ${px}px ${FONT}`; while (g.measureText(label).width > 156 && --px > 18); g.fillText(label, 128, 206); return c;
}
