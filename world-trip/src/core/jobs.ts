import { T } from "./regions.ts";
/* Odd Job spaces: one of these, all equally likely */
export interface Job { id: string; title: string; text: string; pay: number }
const J = (id: string, pay: number, en: string, ja: string, den: string, dja: string): Job => ({ id, pay, title: T(en, ja), text: T(den, dja) });
export const JOBS: Job[] = [
  J("dishes", 3, "Washing dishes", "皿洗い", "A tall pile, all done.", "山もりのお皿をぜんぶ洗った。"), J("dogs", 4, "Walking dogs", "犬の散歩", "Five dogs, five directions.", "5匹が5つの方向へ。なんとか完走。"), J("bags", 5, "Carrying suitcases", "荷物はこび", "The lift was out of order.", "エレベーターは故障中だった。"),
  J("fruit", 6, "Selling fruit", "くだもの売り", "Sold out before noon.", "お昼前に売り切れた。"), J("guide", 7, "Guiding a tour", "ツアーガイド", "Nobody got lost.", "だれも迷子にならなかった。"), J("mural", 8, "Painting a wall", "壁の絵かき", "The whole street came to look.", "近所じゅうの人が見に来た。"),
];
export const jobOf = (id: string) => JOBS.find((j) => j.id === id)!;
