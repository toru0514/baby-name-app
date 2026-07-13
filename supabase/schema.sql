-- ============================================================
-- 赤ちゃん命名サポートアプリ  Supabase スキーマ
-- テーブル接頭辞は nm_ (name maker) で統一
-- 実行: Supabase SQL Editor に貼り付け、または psql で流し込む
-- ============================================================

-- 漢字画数辞書
create table if not exists nm_kanji_dict (
  kanji            text primary key,       -- 漢字1文字
  stroke_new       int not null,           -- 新字体画数
  stroke_old       int,                    -- 旧字体画数(あれば)
  old_form         text,                   -- 旧字体表記(あれば)
  common_readings  text[] default '{}',    -- よく使われる読み
  gender_tendency  text default 'any',     -- boy/girl/any (傾向タグ)
  is_jinmeiyo      boolean default false   -- 人名用漢字か
);

-- 名前候補シード辞書
create table if not exists nm_name_seeds (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,              -- 漢字表記
  reading      text not null,              -- ひらがな読み
  gender       text default 'any',         -- boy/girl/any
  season_tags  text[] default '{}',        -- spring/summer/autumn/winter
  image_tags   text[] default '{}',        -- 優しい/強い/知的 等
  meaning      text                        -- 由来・意味の説明文
);

create index if not exists idx_nm_name_seeds_gender on nm_name_seeds (gender);
create index if not exists idx_nm_name_seeds_season on nm_name_seeds using gin (season_tags);

-- お気に入り(非正規化コピー)
create table if not exists nm_favorites (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  reading       text,
  reason_text   text,
  stroke_count  int,
  gokaku_json   jsonb,                      -- 五格計算結果(あれば)
  memo          text,                       -- ユーザーメモ
  created_at    timestamptz default now()
);

-- 検索条件履歴(再検索・重複防止用)
create table if not exists nm_search_logs (
  id            uuid primary key default gen_random_uuid(),
  request_json  jsonb,
  result_count  int,
  created_at    timestamptz default now()
);

-- 吉凶表(1〜81画) ※アプリは lib/data/strokeFortune.ts を使用するため任意
create table if not exists nm_stroke_fortune (
  stroke   int primary key check (stroke between 1 and 81),
  fortune  text not null,                   -- great/good/bad
  note     text
);
