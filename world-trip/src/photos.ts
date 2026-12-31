/* The photographs on the cards (sources and licence: ASSET_CREDITS.md). Each one is fetched once; a missing one never breaks a card, the caller shows its own drawing instead. */
const URLS = import.meta.glob("./art/photos/*.webp", { eager: true, import: "default", query: "?url" }) as Record<string, string>, GOT = new Map<string, Promise<HTMLImageElement | null>>();
export const photoUrl = (k: string): string | undefined => URLS[`./art/photos/${k}.webp`];
export const loadPhoto = (k: string) => { let p = GOT.get(k); if (!p) GOT.set(k, (p = new Promise((ok) => { const u = photoUrl(k); if (!u) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; }))); return p; };
