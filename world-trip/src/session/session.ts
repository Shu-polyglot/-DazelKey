import type { Action, GameState, Result } from "../core/types.ts";

/**
 * 画面とゲームをつなぐ唯一の窓口。画面は「誰がどこで計算しているか」を知らない。
 *  - いま：LocalSession（この端末で計算、CPUも動かす）
 *  - 将来：RemoteSession（操作をサーバーへ送り、返ってきた Result を onResult に流す）
 */
export interface Session {
  readonly state: GameState;
  /** この端末で操作できる席 */
  readonly seats: readonly number[];
  onResult: (r: Result) => void;
  start(): void;
  /** 人の操作を送る */
  send(by: number, a: Action): void;
  /** 画面の再生が追いついたことを知らせる。ローカルではここで CPU が次の手を打つ */
  ready(): void;
}
