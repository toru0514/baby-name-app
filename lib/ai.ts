import { GoogleGenAI, Type } from "@google/genai";
import type { GenerateRequest } from "@/lib/types";

// ===== AI生成フェーズ (Gemini API) =====
// GEMINI_API_KEY が未設定の場合はスキップ(空配列を返す)。

export type AiCandidate = {
  name: string;
  reading: string;
  reasonText: string;
  imageTags?: string[];
};

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";
const API_KEY =
  process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";

export function isAiConfigured(): boolean {
  return Boolean(API_KEY);
}

const SEASON_LABEL: Record<string, string> = {
  spring: "春",
  summer: "夏",
  autumn: "秋",
  winter: "冬",
};
const GENDER_LABEL: Record<string, string> = {
  boy: "男の子",
  girl: "女の子",
  any: "性別を問わない",
};

/** リクエスト条件から、AIへ渡す指示文を組み立てる。 */
function buildPrompt(req: GenerateRequest, count: number): string {
  const lines: string[] = [];
  lines.push(
    `あなたは日本の命名アドバイザーです。以下の条件に合う赤ちゃんの名前候補を${count}件、日本語で提案してください。`
  );
  lines.push("");
  lines.push("## 条件");
  if (req.gender) lines.push(`- 性別: ${GENDER_LABEL[req.gender] ?? req.gender}`);
  if (req.birthMonth) lines.push(`- 生まれ月: ${req.birthMonth}月`);
  if (req.season) lines.push(`- 季節: ${SEASON_LABEL[req.season] ?? req.season}`);
  if (req.wish) lines.push(`- 込めたい想い・イメージ: ${req.wish}`);
  if (req.preferredKanji)
    lines.push(`- 使いたい漢字: 「${req.preferredKanji}」をなるべく名前に含める`);
  if (req.preferredSound)
    lines.push(`- 使いたい響き: 「${req.preferredSound}」という読みをなるべく活かす`);
  if (req.excludeNames && req.excludeNames.length > 0)
    lines.push(
      `- 除外(これらと重複しない別の候補を出す): ${req.excludeNames.join("、")}`
    );
  lines.push("");
  lines.push("## 指示");
  lines.push("- 実在しうる自然な日本人の名前にすること。奇抜すぎる当て字は避ける。");
  lines.push("- reading は必ず正しいひらがなの読みにすること。");
  lines.push(
    "- reasonText には、その名前に込められた意味・由来を1〜2文の温かい日本語で書くこと。"
  );
  lines.push(
    "- imageTags には、その名前の印象を表す短い語(例: 優しい/明るい/知的/力強い)を1〜3個。"
  );
  lines.push("- 想いが入力されている場合は、その想いを強く反映すること。");
  return lines.join("\n");
}

const OUTPUT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    candidates: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "漢字表記の名前" },
          reading: { type: Type.STRING, description: "ひらがなの読み" },
          reasonText: { type: Type.STRING, description: "由来・意味の説明文" },
          imageTags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "印象を表す短い語",
          },
        },
        required: ["name", "reading", "reasonText", "imageTags"],
        propertyOrdering: ["name", "reading", "reasonText", "imageTags"],
      },
    },
  },
  required: ["candidates"],
};

/**
 * Gemini API で名前候補を生成する。
 * 未設定・エラー時は空配列＋エラーメッセージを返し、DB検索結果のみで成立させる。
 */
export async function generateWithAi(
  req: GenerateRequest,
  count = 8
): Promise<{ candidates: AiCandidate[]; error?: string }> {
  if (!isAiConfigured()) {
    return { candidates: [], error: "GEMINI_API_KEY 未設定のため AI 生成をスキップ" };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: API_KEY });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: buildPrompt(req, count),
      config: {
        responseMimeType: "application/json",
        responseSchema: OUTPUT_SCHEMA,
      },
    });

    const text = response.text;
    if (!text) {
      return { candidates: [], error: "AI応答にテキストが含まれていません" };
    }

    const parsed = JSON.parse(text) as { candidates: AiCandidate[] };
    const candidates = (parsed.candidates ?? []).filter(
      (c) => c.name && c.reading
    );
    return { candidates };
  } catch (e: any) {
    console.error("[ai] 生成に失敗:", e);
    return {
      candidates: [],
      error: `AI生成に失敗: ${String(e?.message ?? e)}`,
    };
  }
}
