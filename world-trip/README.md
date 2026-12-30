# ぐるっとワールド（地球儀すごろく）

Three.js + TypeScript + Vite。1台で1〜4人、残りの席はCPU。

```bash
npm ci
npm run dev
npm test
npm run build
```

## 構成

| 場所 | 役割 |
|---|---|
| `src/core/` | 盤面、ルール、CPU。画面にも通信にも依存しない。`reduce(状態, 席, 操作)` が新しい状態と「起きたこと」を返す |
| `src/session/` | 画面とゲームの窓口（`Session`）。いまは `LocalSession` だけ |
| `src/view/` | 3D表示。`src/ui/` は文字とボタン |
| `src/main.ts` | `Director` が「起きたこと」を順番に再生する |

## オンライン対戦を足すとき

1. サーバーで `src/core/` をそのまま動かし、部屋ごとに `GameState` を持つ。操作は `isLegal` で確かめてから `reduce` に渡す。
2. `Session` を実装した `RemoteSession` を作る。`send` は操作をサーバーへ送り、届いた結果を `onResult` に渡す。`seats` は自分の席だけにする。`ready` は何もしない。
3. 端末へ送る状態からは `rng` を消す。残すと、次に出る目が分かってしまう。
4. 再接続には `seq` を使う。抜けがあれば最新の状態を取り直す。`Director` には途中の状態から始める処理がまだない。

## 素材

- 3Dモデル、絵、音はすべてコードで作っている。
- 地形：`world-atlas`（Natural Earth、パブリックドメイン）。書体：M PLUS Rounded 1c（SIL OFL 1.1）。
- 都市の位置は、見やすいように少しずらしている。国境や領土についての見解を示すものではない。
