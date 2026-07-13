import type {
  GenerateRequest,
  GenerateResponse,
  NameCandidate,
  Season,
  Fortune,
  SortKey,
} from "@/lib/types";
import type { NameSeed } from "@/lib/data/nameSeeds";
import { fetchNameSeeds } from "@/lib/dataSource";
import { generateWithAi } from "@/lib/ai";
import { nameStrokeCount, calcGokaku } from "@/lib/seimei";

// ===== 名前候補生成ロジック(DB検索＋AI生成ハイブリッド) =====

const DB_LIMIT = 25; // DB検索の最大取得件数
const AI_THRESHOLD = 15; // DB結果がこれ未満ならAI生成を併用
const FORTUNE_RANK: Record<Fortune, number> = { great: 0, good: 1, bad: 2 };

/** 生まれ月から季節を導出する。 */
export function monthToSeason(m?: number): Season | undefined {
  if (!m) return undefined;
  if (m >= 3 && m <= 5) return "spring";
  if (m >= 6 && m <= 8) return "summer";
  if (m >= 9 && m <= 11) return "autumn";
  return "winter"; // 12, 1, 2
}

/** DB検索フェーズ: シードをフィルタ・スコアリングして候補を返す。 */
function searchSeeds(seeds: NameSeed[], req: GenerateRequest): NameSeed[] {
  const season = req.season ?? monthToSeason(req.birthMonth);
  const wish = (req.wish ?? "").trim();

  const scored = seeds
    .filter((s) => {
      // 性別ハードフィルタ(any は常に許容)
      if (req.gender && req.gender !== "any") {
        if (s.gender !== req.gender && s.gender !== "any") return false;
      }
      // 使いたい漢字は完全一致(含む)を必須にする
      if (req.preferredKanji && !s.name.includes(req.preferredKanji)) return false;
      // 使いたい響きは読みに含むことを必須にする
      if (req.preferredSound && !s.reading.includes(req.preferredSound))
        return false;
      return true;
    })
    .map((s) => {
      let score = 0;
      if (season && s.seasonTags.includes(season)) score += 3;
      if (req.preferredKanji && s.name.includes(req.preferredKanji)) score += 5;
      if (req.preferredSound && s.reading.includes(req.preferredSound)) score += 4;
      if (wish) {
        for (const tag of s.imageTags) {
          if (wish.includes(tag)) score += 2;
        }
      }
      // 性別を明示指定していて、ぴったり一致(any でない)なら微加点
      if (req.gender && req.gender !== "any" && s.gender === req.gender) score += 1;
      return { seed: s, score };
    });

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, DB_LIMIT).map((x) => x.seed);
}

/** シード/AI候補に画数・五格を付与して NameCandidate 化する。 */
function toCandidate(
  base: {
    name: string;
    reading: string;
    reasonText: string;
    imageTags?: string[];
    source: "db" | "ai";
  },
  req: GenerateRequest
): NameCandidate {
  const useOldForm = Boolean(req.useOldForm);
  const strokeCount = nameStrokeCount(base.name, useOldForm);
  const surname = (req.surname ?? "").trim();
  const gokaku = surname
    ? calcGokaku(surname, base.name, useOldForm)
    : undefined;
  return {
    name: base.name,
    reading: base.reading,
    source: base.source,
    reasonText: base.reasonText,
    strokeCount,
    gokaku,
    imageTags: base.imageTags,
  };
}

/** 最終的な並び替え。 */
function sortCandidates(
  list: NameCandidate[],
  sortKey: SortKey,
  preferLuckyOnly: boolean
): NameCandidate[] {
  const arr = [...list];
  if (sortKey === "strokeAsc") {
    arr.sort((a, b) => a.strokeCount - b.strokeCount);
  } else if (sortKey === "newest") {
    // AI生成(新しい発想)を先頭に
    arr.sort((a, b) => (a.source === b.source ? 0 : a.source === "ai" ? -1 : 1));
  } else {
    // lucky: 五格の総合評価が良い順。苗字なしなら画数少ない順にフォールバック。
    arr.sort((a, b) => {
      const fa = a.gokaku ? FORTUNE_RANK[a.gokaku.overall] : 1.5;
      const fb = b.gokaku ? FORTUNE_RANK[b.gokaku.overall] : 1.5;
      if (fa !== fb) return fa - fb;
      return a.strokeCount - b.strokeCount;
    });
  }

  // 吉数優先チェックON: 凶(bad)候補を末尾へ(除外はしない)
  if (preferLuckyOnly) {
    arr.sort((a, b) => {
      const ba = a.gokaku?.overall === "bad" ? 1 : 0;
      const bb = b.gokaku?.overall === "bad" ? 1 : 0;
      return ba - bb;
    });
  }
  return arr;
}

/** メイン: DB検索 → AI生成(必要時) → 画数付与 → 並び替え。 */
export async function generateCandidates(
  req: GenerateRequest,
  sortKey: SortKey = "lucky"
): Promise<GenerateResponse> {
  // Step 1: DB検索
  const { seeds, source: dataSource } = await fetchNameSeeds();
  const dbSeeds = searchSeeds(seeds, req);
  const existingNames = new Set(dbSeeds.map((s) => s.name));
  (req.excludeNames ?? []).forEach((n) => existingNames.add(n));

  const dbCandidates: NameCandidate[] = dbSeeds
    .filter((s) => !(req.excludeNames ?? []).includes(s.name))
    .map((s) =>
      toCandidate(
        {
          name: s.name,
          reading: s.reading,
          reasonText: s.meaning,
          imageTags: s.imageTags,
          source: "db",
        },
        req
      )
    );

  // Step 2: AI生成フェーズ(想いが入力されている、またはDB結果が少ない場合)
  const shouldUseAi =
    Boolean((req.wish ?? "").trim()) || dbCandidates.length < AI_THRESHOLD;
  let aiCandidates: NameCandidate[] = [];
  let aiUsed = false;
  let aiError: string | undefined;

  if (shouldUseAi) {
    const excludeForAi = [
      ...existingNames,
      ...dbCandidates.map((c) => c.name),
    ];
    const { candidates, error } = await generateWithAi(
      { ...req, excludeNames: excludeForAi },
      8
    );
    aiError = error;
    aiUsed = candidates.length > 0;
    aiCandidates = candidates
      .filter((c) => !existingNames.has(c.name))
      .map((c) =>
        toCandidate(
          {
            name: c.name,
            reading: c.reading,
            reasonText: c.reasonText,
            imageTags: c.imageTags,
            source: "ai",
          },
          req
        )
      );
  }

  // Step 3: 合算・重複排除・並び替え
  const seen = new Set<string>();
  const merged = [...dbCandidates, ...aiCandidates].filter((c) => {
    const key = `${c.name}|${c.reading}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const candidates = sortCandidates(
    merged,
    sortKey,
    Boolean(req.preferLuckyOnly)
  );

  return {
    candidates,
    meta: {
      dbCount: dbCandidates.length,
      aiCount: aiCandidates.length,
      aiUsed,
      aiError,
      dataSource,
    },
  };
}
