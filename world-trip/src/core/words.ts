/* A text that is written once in both languages. ja.ts picks up WORDS. */
export const WORDS: Record<string, string> = {};
export const T = (en: string, ja: string) => { WORDS[en] = ja; return en; };
