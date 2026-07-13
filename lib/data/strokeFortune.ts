import type { Fortune } from "@/lib/types";

// ===== 1〜81画の吉凶表 (熊崎式・簡易3段階) =====
// 設計書 5-3 の「一般的な吉数」を基準に、大吉(great)/吉(good)/凶(bad) を割り当てる。
// あくまで参考情報。流派により差異がある。

/** 設計書記載の一般的な吉数 */
const LUCKY_NUMBERS = new Set<number>([
  1, 3, 5, 6, 7, 8, 11, 13, 15, 16, 17, 18, 21, 23, 24, 25, 29, 31, 32, 33, 35,
  37, 38, 39, 41, 45, 47, 48, 52, 57, 58, 61, 63, 65, 67, 68, 81,
]);

/** 吉数の中でも特に良いとされる大吉数 */
const GREAT_NUMBERS = new Set<number>([
  1, 3, 5, 6, 7, 8, 11, 13, 15, 16, 21, 23, 24, 31, 32, 33, 35, 37, 39, 41, 45,
  47, 48, 52, 57, 63, 65, 67, 81,
]);

/** 81 を超える画数を 1〜81 に正規化する (81 で割った余り。0 は 81) */
export function normalizeStroke(n: number): number {
  if (n <= 0) return 0;
  if (n <= 81) return n;
  const mod = n % 81;
  return mod === 0 ? 81 : mod;
}

/** 画数から吉凶を判定する */
export function fortuneOf(stroke: number): Fortune {
  const n = normalizeStroke(stroke);
  if (GREAT_NUMBERS.has(n)) return "great";
  if (LUCKY_NUMBERS.has(n)) return "good";
  return "bad";
}

export const FORTUNE_LABEL: Record<Fortune, string> = {
  great: "大吉",
  good: "吉",
  bad: "凶",
};
