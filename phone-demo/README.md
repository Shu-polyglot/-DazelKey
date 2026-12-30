# AI電話受付デモ：音声の層

居酒屋（izakaya-ai-phone-demo）と水道（ai-phone-reception-demo）の両方に、同じ音声の層を重ねる。会話の進行（voice.js / talk-*.js）は変更していない。

| ファイル | 役割 |
|---|---|
| `src/speech.js` | 台本・相づち・間・再生・言い直しの受け止め・名前（明日香、今日子など）と日付の見分け・フォールバック（ブラウザ側） |
| `src/listen.js` | マイクの聞き取りと割り込み。公開時に `/mic.js` を置き換える |
| `lib/tts.js` | 音声サービスの切替、店舗ごとの声、キャッシュキー |
| `lib/limits.js` | 回数と字数の上限 |
| `lib/phrases.json` | 定型文（`node scripts/phrases.js` で作り直す） |
| `api/tts.js` | `POST /api/tts {text, tenant, intent}` |
| `speech-build.js` | `build.js` のあとに実行。層の差し込み、定型文の事前生成、`/voice-ab/` の作成 |

## 声を有効にする

Vercel の両プロジェクトに環境変数を設定し、再デプロイする（**変更は再デプロイするまで効かない**）。キーはリポジトリにもブラウザにも置かない。

| 変数 | 内容 |
|---|---|
| `TTS_PROVIDER` | `google` / `elevenlabs` / `cartesia` / `azure` |
| `GOOGLE_TTS_API_KEY` ほか | `ELEVENLABS_API_KEY`、`CARTESIA_API_KEY`、`AZURE_SPEECH_KEY` と `AZURE_SPEECH_REGION` |
| `TTS_COMMERCIAL_LICENSE=true` | ElevenLabs / Cartesia で必須。商用利用できる契約を確認してから設定する |
| `TTS_VOICE_IZAKAYA` / `TTS_VOICE_SUIDO` | 声のID。試聴して決める |
| `TTS_MODEL` | モデルの変更 |
| `TTS_ENABLED=false` | 停止。ブラウザの音声に戻る |
| `TTS_DAILY_CHARS` / `TTS_MONTHLY_CHARS` | 1プロジェクトあたりの上限（既定 2,500 / 70,000字） |

上限の計数は Vercel Runtime Cache による概算で、厳密ではない。確実に止めるには、音声サービス側でも割り当て上限を設定する。

## 話し方の調整

- 台本は `src/speech.js` の `SCRIPT`、間の幅は `PAUSE`（ミリ秒）、速さは `lib/tts.js` の `TENANTS`（`careful` は日時・番号・最終確認用）。
- 台本を変えたら `node scripts/phrases.js` で定型文を作り直す。忘れると、その文は通話のたびに生成される。
- Google の `[pause short]` は実測で約0.46秒以上あき、目標の間より長い。最後の復唱の項目間だけに使い、文と文の間はブラウザ側で作る。
- 音声の前後の無音と音量は、再生時にブラウザ側でそろえる（`shape`）。

## 割り込み

- パソコンは自動。声が約0.1秒続くと音量を下げ、約0.36秒で止め、言葉と分かれば聞く側へ回る。言葉が来なければ、止めた文から話し直す。
- スマホは、マイクボタンか文字入力で割り込む。自動の割り込みは `?barge=1` を付けたときだけ（実機で未確認のため）。`?barge=0` で全端末オフ。

## テスト

`npm install` のあと `npm test`（単体）と `node test/e2e.cjs`（Chromium）。音声認識・端末の声・クラウド音声は模擬であり、実際の聞こえ方は確認できない。

## 公開の注意

- 両デモのビルド元一式は Vercel のデプロイにだけあり、このリポジトリにはない。ここにあるのは音声の層と、変更していない `voice.js` / `talk-*.js` の写しだけ。
- 公開には、直前の本番デプロイのファイル一式を使い、`deploy/package.<プロジェクト名>.json` を `package.json`、`deploy/vercel.json` を `vercel.json` として置く。
- 音声の層がない古い手元のコピーから公開すると、この変更は消える。
