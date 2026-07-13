import type { GokakuCell, GokakuResult, Fortune } from "@/lib/types";
import { KANJI_DICT, KANA_STROKES } from "@/lib/data/kanjiDict";
import { fortuneOf, normalizeStroke } from "@/lib/data/strokeFortune";

// ===== 姓名判断(五格)計算ロジック =====
// 設計書 5. に準拠。新字体ベースを標準とし、旧字体はオプション。

/** 1文字の画数を返す。辞書に無ければ null。 */
export function charStroke(ch: string, useOldForm = false): number | null {
  const entry = KANJI_DICT[ch];
  if (entry) {
    if (useOldForm && entry.strokeOld != null) return entry.strokeOld;
    return entry.strokeNew;
  }
  if (ch in KANA_STROKES) return KANA_STROKES[ch];
  return null;
}

export type StrokeBreakdown = {
  perChar: number[]; // 各文字の画数(不明は 0)
  total: number; // 合計
  hasUnknown: boolean; // 辞書に無い文字が含まれるか
};

/** 文字列の画数内訳を返す。 */
export function stringStrokes(str: string, useOldForm = false): StrokeBreakdown {
  const chars = Array.from(str.trim());
  const perChar: number[] = [];
  let hasUnknown = false;
  for (const ch of chars) {
    const s = charStroke(ch, useOldForm);
    if (s == null) {
      hasUnknown = true;
      perChar.push(0);
    } else {
      perChar.push(s);
    }
  }
  const total = perChar.reduce((a, b) => a + b, 0);
  return { perChar, total, hasUnknown };
}

/** 名前単体の総画数(地格ベース)。設計書 5-4。 */
export function nameStrokeCount(name: string, useOldForm = false): number {
  return stringStrokes(name, useOldForm).total;
}

function cell(stroke: number): GokakuCell {
  const n = normalizeStroke(stroke);
  return { stroke: n, fortune: fortuneOf(n) };
}

const REISU = 1; // 霊数

/**
 * 五格を計算する。
 * 苗字が1文字/名前が1文字の場合は不足側に霊数(+1)を補う。
 * 外格 = 天格 + 地格 - 人格 (霊数込みの合計から人格を引く一般式)。
 * 総格 = 実画数合計 (霊数なし)。
 */
export function calcGokaku(
  surname: string,
  name: string,
  useOldForm = false
): GokakuResult {
  const sn = stringStrokes(surname, useOldForm);
  const nm = stringStrokes(name, useOldForm);

  const surnameStrokes = sn.perChar;
  const nameStrokes = nm.perChar;

  // 霊数補正: 1文字の側に +1
  const surnameRei = surnameStrokes.length === 1 ? REISU : 0;
  const nameRei = nameStrokes.length === 1 ? REISU : 0;

  const tenkaku = sn.total + surnameRei; // 天格
  const chikaku = nm.total + nameRei; // 地格

  const jinkakuStroke =
    (surnameStrokes[surnameStrokes.length - 1] ?? 0) + (nameStrokes[0] ?? 0); // 人格

  const soukaku = sn.total + nm.total; // 総格 (実画数)
  const gaikaku = tenkaku + chikaku - jinkakuStroke; // 外格

  const tenkakuCell = cell(tenkaku);
  const jinkakuCell = cell(jinkakuStroke);
  const chikakuCell = cell(chikaku);
  const gaikakuCell = cell(gaikaku);
  const soukakuCell = cell(soukaku);

  return {
    tenkaku: tenkakuCell,
    jinkaku: jinkakuCell,
    chikaku: chikakuCell,
    gaikaku: gaikakuCell,
    soukaku: soukakuCell,
    overall: overallFortune([
      jinkakuCell.fortune,
      soukakuCell.fortune,
      chikakuCell.fortune,
      gaikakuCell.fortune,
    ]),
    usedOldForm: useOldForm,
  };
}

/** 人格・総格・地格・外格の吉凶から総合評価を出す。 */
function overallFortune(cells: Fortune[]): Fortune {
  const bad = cells.filter((f) => f === "bad").length;
  const great = cells.filter((f) => f === "great").length;
  if (bad === 0 && great >= 3) return "great";
  if (bad <= 1) return "good";
  return "bad";
}
