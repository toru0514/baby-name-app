import { NextResponse } from "next/server";
import { KANJI_DICT, KANA_STROKES } from "@/lib/data/kanjiDict";
import { charStroke, stringStrokes } from "@/lib/seimei";

export const runtime = "nodejs";

// 画数辞書検索API
// GET /api/kanji?q=陽        → 1文字の画数情報
// GET /api/kanji?text=陽翔    → 文字列の画数内訳・合計
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  const text = searchParams.get("text");
  const useOldForm = searchParams.get("oldForm") === "1";

  if (q) {
    const ch = Array.from(q)[0];
    const entry = KANJI_DICT[ch];
    if (entry) {
      return NextResponse.json({
        kanji: ch,
        strokeNew: entry.strokeNew,
        strokeOld: entry.strokeOld ?? null,
        oldForm: entry.oldForm ?? null,
        readings: entry.readings,
        genderTendency: entry.genderTendency,
        isJinmeiyo: entry.isJinmeiyo,
      });
    }
    if (ch in KANA_STROKES) {
      return NextResponse.json({ kanji: ch, strokeNew: KANA_STROKES[ch], kana: true });
    }
    return NextResponse.json(
      { kanji: ch, error: "辞書に見つかりません" },
      { status: 404 }
    );
  }

  if (text) {
    const breakdown = stringStrokes(text, useOldForm);
    const perChar = Array.from(text).map((ch, i) => ({
      char: ch,
      stroke: charStroke(ch, useOldForm),
      value: breakdown.perChar[i],
    }));
    return NextResponse.json({
      text,
      perChar,
      total: breakdown.total,
      hasUnknown: breakdown.hasUnknown,
      useOldForm,
    });
  }

  return NextResponse.json(
    { error: "クエリ q(1文字) または text(文字列) を指定してください" },
    { status: 400 }
  );
}
