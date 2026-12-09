# Cadence 教員手帳

先生のための手帳アプリです。予定・行事、時間割、やること、日ごとのメモ、児童の出欠を1つにまとめます。
iPhone・iPad・パソコンのブラウザで使えます。iPad ではホーム画面に追加すると、アプリのように開けます。

- 公開ページ：https://purin620.github.io/task-app/
- インストール不要。データはその端末のブラウザの中だけに保存され、外には送られません。

## できること

| 画面 | 内容 |
|---|---|
| 1日 | 行事の帯、予定、時間割（その日だけ変更できる）、この日までのやること、メモ、出欠、児童ごとのメモ、これから7日間 |
| 月 | 月のカレンダー（祝日・行事・期限・出欠・時間割）、月の出欠まとめ、月の行事一覧、印刷 |
| 時間割 | 「この週」と「基本の時間割」、週の時数、印刷 |
| やること | 期限・種類・優先度で整理。期限切れ／きょう／1週間以内…に分けて表示 |
| 設定 | 校時と時刻、時間割のボタン、児童の呼び名、予定の種類、やることの種類、見た目、バックアップ |

そのほか：🔍 さがす（Ctrl＋K / ⌘＋K）、消したものを「元にもどす」、電波がなくても開ける、ダークモード。

## データとバックアップ

- データはブラウザの localStorage（`cadence.v2`）に保存します。ほかの端末とは共有されません。
- ブラウザのデータを消すとなくなることがあるため、「設定 → データ → ファイルに書き出す」でときどきバックアップしてください（14日たつと案内が出ます）。
- 児童は実名ではなく、イニシャルや呼び名で書いてください。

## 開発

```
docs/
├── index.html              # アプリ本体（HTML・CSS・JS を1ファイル）
├── sw.js                   # オフライン用（更新したら VERSION を上げる）
├── manifest.webmanifest
├── icons/
└── shugo-jutsugo-slot.html # 別アプリ（Cadence とは無関係）
tests/smoke.js              # 動作確認（Playwright）
tools/build_artifact.py     # claude.ai Artifact 版を作る
```

```bash
npm install            # はじめだけ
npm start              # http://localhost:3000 で確認
npm test               # 動作確認（Playwright と Chromium が必要）
npm run build:artifact # dist/cadence_artifact.html を作る
```

`docs/index.html` をブラウザで直接開いても動きます（オフライン機能だけは https か localhost のときに働きます）。
GitHub Pages は main ブランチの `/docs` を公開しています。

くわしい設計・データ構造・運用のきまりは [CLAUDE.md](CLAUDE.md) にあります。
