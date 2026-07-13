// 内蔵データ(lib/data/*) から Supabase 投入用の SQL を生成する。
// 実行: node scripts/generate-seed-sql.ts > supabase/seed.sql
// (Node 22+ の TypeScript 型ストリップ機能で直接実行できます)

import { NAME_SEEDS } from "../lib/data/nameSeeds.ts";
import { KANJI_DICT } from "../lib/data/kanjiDict.ts";
import { fortuneOf, FORTUNE_LABEL } from "../lib/data/strokeFortune.ts";

function q(s: string | null | undefined): string {
  if (s == null) return "null";
  return `'${String(s).replace(/'/g, "''")}'`;
}
function arr(a: string[]): string {
  if (!a || a.length === 0) return "'{}'";
  return `array[${a.map(q).join(", ")}]::text[]`;
}

const out: string[] = [];
out.push("-- 自動生成: node scripts/generate-seed-sql.ts");
out.push("begin;");

// nm_kanji_dict
out.push("\n-- nm_kanji_dict");
out.push("truncate nm_kanji_dict;");
for (const [kanji, e] of Object.entries(KANJI_DICT)) {
  out.push(
    `insert into nm_kanji_dict (kanji, stroke_new, stroke_old, old_form, common_readings, gender_tendency, is_jinmeiyo) values (${q(
      kanji
    )}, ${e.strokeNew}, ${e.strokeOld ?? "null"}, ${q(e.oldForm)}, ${arr(
      e.readings
    )}, ${q(e.genderTendency)}, ${e.isJinmeiyo});`
  );
}

// nm_name_seeds
out.push("\n-- nm_name_seeds");
out.push("truncate nm_name_seeds;");
for (const s of NAME_SEEDS) {
  out.push(
    `insert into nm_name_seeds (name, reading, gender, season_tags, image_tags, meaning) values (${q(
      s.name
    )}, ${q(s.reading)}, ${q(s.gender)}, ${arr(s.seasonTags)}, ${arr(
      s.imageTags
    )}, ${q(s.meaning)});`
  );
}

// nm_stroke_fortune (1〜81)
out.push("\n-- nm_stroke_fortune");
out.push("truncate nm_stroke_fortune;");
for (let n = 1; n <= 81; n++) {
  const f = fortuneOf(n);
  out.push(
    `insert into nm_stroke_fortune (stroke, fortune, note) values (${n}, ${q(
      f
    )}, ${q(FORTUNE_LABEL[f])});`
  );
}

out.push("\ncommit;");
console.log(out.join("\n"));
