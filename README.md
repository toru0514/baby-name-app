# 赤ちゃん命名サポートアプリ 👶

性別・生まれ月/季節・込めたい想い・使いたい漢字/音・画数希望などの条件（すべて任意）から、
**内蔵の名前辞書検索 ＋ AI生成** を組み合わせて名前候補を提案する個人利用ツールです。
気に入った候補はお気に入り登録して後から見返せます。

設計書 v1.0 に準拠。Next.js 14 (App Router) + Supabase + Gemini API 構成。

## 特長

- **条件はすべて任意** — 何も入力しなくても「とりあえず候補を見る」が成立します
- **APIキーなしでも動作** — Supabase 未接続時は内蔵辞書、Gemini API 未設定時は辞書検索のみで候補を返します
- **姓名判断** — 苗字を入れると五格（天格・人格・地格・外格・総格）を計算し大吉/吉/凶バッジを表示。未入力なら名前単体の画数のみ参考表示
- **旧字体オプション** — 沢→澤 等の新旧字体変換に対応

## セットアップ

```bash
npm install
cp .env.example .env.local   # 必要に応じて APIキーを設定(未設定でも動きます)
npm run dev                  # http://localhost:3000
```

> ポート 3000 が使用中の場合は `PORT=3100 npm run dev` などで変更できます。

### 環境変数（すべて任意）

| 変数 | 説明 |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 設定すると名前シードを `nm_name_seeds` から取得。未設定なら内蔵データ (`lib/data/`) を使用 |
| `GEMINI_API_KEY` | 設定すると「込めたい想い」を反映した AI 生成を併用。未設定ならスキップ（[Google AI Studio](https://aistudio.google.com/apikey) で取得） |
| `GEMINI_MODEL` | 使用モデル（既定 `gemini-2.5-flash`） |

## 構成

```
app/
  page.tsx            条件入力フォーム
  results/page.tsx    候補一覧（タブ/並び替え/もっと見る）
  favorites/page.tsx  お気に入り（メモ・削除）
  api/generate/route.ts  生成API（DB検索＋AI生成）
  api/kanji/route.ts     画数辞書検索API
lib/
  seimei.ts           姓名判断（五格）計算ロジック
  generate.ts         候補生成オーケストレーション
  ai.ts               Gemini API 連携（AI生成フェーズ）
  dataSource.ts       Supabase or 内蔵データの切り替え
  favoritesStore.ts   お気に入り（localStorage）
  data/
    kanjiDict.ts       漢字画数辞書（413字）＋かな画数表
    nameSeeds.ts       名前候補シード（213件）
    strokeFortune.ts   1〜81画の吉凶表
supabase/
  schema.sql          nm_ プレフィックスのテーブル定義
  seed.sql            内蔵データからの投入用SQL（生成済み）
scripts/
  generate-seed-sql.ts  内蔵データ → seed.sql 生成
```

## テスト

```bash
npm test        # 姓名判断ロジックの単体テスト（24件）
```

`山田太郎`＝人格9/総格21、霊数補正、旧字体計算、81画正規化などを検証しています。

## Supabase を使う場合（任意）

1. `supabase/schema.sql` を Supabase SQL Editor で実行してテーブルを作成
2. `supabase/seed.sql` を実行して内蔵データを投入（`node scripts/generate-seed-sql.ts > supabase/seed.sql` で再生成可）
3. `.env.local` に `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` を設定

## 実装メモ

- **お気に入り** はブラウザの localStorage に保存します（APIキー不要で動くように）。設計書の `nm_favorites` テーブルはサーバー同期を後付けする場合の受け皿として schema.sql に用意しています。
- **姓名判断** は熊崎式・五格分類法（新字体ベース）に準拠。外格 = 天格＋地格－人格、総格は実画数合計。1〜2文字の姓名には霊数(+1)を補います。あくまで参考情報です。
- 画数辞書に無い漢字（AI生成の一部当て字など）は画数0として扱い、`hasUnknown` で判別します。
