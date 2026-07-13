// ===== 共通型定義 =====

export type Gender = "boy" | "girl" | "any";
export type Season = "spring" | "summer" | "autumn" | "winter";

/** /api/generate へのリクエスト。全項目 optional。 */
export type GenerateRequest = {
  gender?: Gender;
  birthMonth?: number; // 1-12
  season?: Season;
  wish?: string; // 込めたい想い(自由記述)
  preferredKanji?: string; // 使いたい漢字
  preferredSound?: string; // 使いたい読み(ひらがな)
  surname?: string; // 苗字(画数計算用)
  preferLuckyOnly?: boolean;
  useOldForm?: boolean; // 旧字体で計算するか
  excludeNames?: string[]; // 「もっと見る」で既出を除外
};

export type SortKey = "lucky" | "strokeAsc" | "newest";

/** 吉凶の3段階バッジ */
export type Fortune = "great" | "good" | "bad";

/** 各格の計算結果 */
export type GokakuCell = {
  stroke: number; // 画数 (81 超は 81 で正規化済み)
  fortune: Fortune;
};

/** 五格計算結果 */
export type GokakuResult = {
  tenkaku: GokakuCell; // 天格 (参考のみ)
  jinkaku: GokakuCell; // 人格
  chikaku: GokakuCell; // 地格
  gaikaku: GokakuCell; // 外格
  soukaku: GokakuCell; // 総格
  /** 総合評価(人格・総格・地格・外格の吉数割合から算出) */
  overall: Fortune;
  usedOldForm: boolean;
};

/** 名前候補 */
export type NameCandidate = {
  name: string; // 漢字表記
  reading: string; // ひらがな読み
  source: "db" | "ai";
  reasonText: string; // 由来・込められた意味
  strokeCount: number; // 名前単体の総画数(地格ベース)
  gokaku?: GokakuResult; // 苗字入力時のみ
  imageTags?: string[];
};

export type GenerateResponse = {
  candidates: NameCandidate[];
  meta: {
    dbCount: number;
    aiCount: number;
    aiUsed: boolean;
    aiError?: string;
    dataSource: "supabase" | "local";
  };
};

/** お気に入り(非正規化コピー) */
export type Favorite = {
  id: string;
  name: string;
  reading: string;
  reasonText: string;
  strokeCount: number;
  gokaku?: GokakuResult;
  memo?: string;
  createdAt: string;
};
