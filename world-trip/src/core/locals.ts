import { T, type RegionKey } from "./regions.ts";

/* ---- the locals: one per region, who stands in the square of every named place there ---- */
export interface Local { region: RegionKey; name: string; job: string; hello: string; look: number[] }
const N = (region: RegionKey, name: string, job: string, hello: string, ...look: number[]): Local => ({ region, name, job, hello, look });
/* look: body, face, skin, hair, hair color, eyes, eye color, brows, mouth, extra, outfit, outfit color */
export const LOCALS: Local[] = [
  N("europe", T("Camille", "カミーユ"), T("baker", "パン職人"), T("Bonjour! Up since four, like every baker.", "ボンジュール！パン屋の朝は4時から。"), 0, 0, 1, 5, 2, 0, 3, 0, 0, 0, 0, 8),
  N("north", T("Sigrún", "シグルン"), T("hot spring guide", "温泉ガイド"), T("No bad weather here, only bad clothes.", "悪い天気はない。悪い服があるだけ。"), 1, 1, 0, 6, 5, 0, 2, 0, 0, 0, 5, 4),
  N("nafrica", T("Youssef", "ユセフ"), T("felucca captain", "帆船の船長"), T("The river is patient. Are you?", "川は気が長い。あなたはどうかな？"), 1, 0, 4, 4, 0, 0, 0, 2, 0, 2, 2, 8),
  N("safrica", T("Wanjiru", "ワンジル"), T("park ranger", "国立公園のレンジャー"), T("Quiet. The elephants were here first.", "しーっ。ここはゾウが先輩。"), 1, 0, 6, 10, 0, 0, 0, 1, 0, 0, 3, 5),
  N("sasia", T("Tenzin", "テンジン"), T("mountain guide", "山岳ガイド"), T("Slowly, slowly. The mountain waits.", "ゆっくり、ゆっくり。山はにげない。"), 1, 1, 3, 4, 0, 2, 0, 1, 0, 0, 3, 0),
  N("easia", T("Haruka", "ハルカ"), T("train conductor", "車掌"), T("Welcome aboard. Doors close in one minute.", "ご乗車ありがとうございます。発車まで1分です。"), 0, 0, 1, 5, 0, 1, 0, 0, 0, 0, 3, 7),
  N("seasia", T("Somchai", "ソムチャイ"), T("tuk-tuk driver", "トゥクトゥク運転手"), T("Where to? I know every shortcut.", "どこまで？近道なら全部知ってるよ。"), 2, 1, 3, 7, 0, 2, 0, 1, 1, 0, 4, 3),
  N("oceania", T("Mia", "ミア"), T("reef diver", "サンゴ礁のダイバー"), T("G'day! The reef looks great this week.", "グッダイ！今週のサンゴは最高だよ。"), 1, 0, 2, 2, 5, 0, 2, 0, 1, 0, 5, 1),
  N("namerica", T("Jordan", "ジョーダン"), T("bush pilot", "辺境パイロット"), T("Fog, snow, moose on the runway. Busy day.", "霧に雪、滑走路にヘラジカ。いそがしい日だ。"), 2, 4, 5, 9, 0, 0, 0, 2, 0, 1, 3, 9),
  N("latin", T("Valentina", "バレンティーナ"), T("band leader", "バンドリーダー"), T("Can you clap in time? Then stay!", "手拍子できる？なら仲間だね！"), 1, 0, 3, 0, 1, 4, 1, 0, 1, 0, 0, 6),
];
export const localIn = (k: RegionKey) => LOCALS.find((l) => l.region === k)!;
