import { NextResponse } from "next/server";
import type { GenerateRequest, SortKey } from "@/lib/types";
import { generateCandidates } from "@/lib/generate";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const VALID_GENDERS = new Set(["boy", "girl", "any"]);
const VALID_SEASONS = new Set(["spring", "summer", "autumn", "winter"]);
const VALID_SORTS = new Set(["lucky", "strokeAsc", "newest"]);

/** リクエストのバリデーション。全項目 optional。不正値は無視(undefined化)する。 */
function parseRequest(body: any): { req: GenerateRequest; sortKey: SortKey } {
  const req: GenerateRequest = {};

  if (typeof body?.gender === "string" && VALID_GENDERS.has(body.gender))
    req.gender = body.gender;

  if (typeof body?.birthMonth === "number") {
    const m = Math.trunc(body.birthMonth);
    if (m >= 1 && m <= 12) req.birthMonth = m;
  }

  if (typeof body?.season === "string" && VALID_SEASONS.has(body.season))
    req.season = body.season;

  if (typeof body?.wish === "string" && body.wish.trim())
    req.wish = body.wish.trim().slice(0, 500);

  if (typeof body?.preferredKanji === "string" && body.preferredKanji.trim())
    req.preferredKanji = body.preferredKanji.trim().slice(0, 10);

  if (typeof body?.preferredSound === "string" && body.preferredSound.trim())
    req.preferredSound = body.preferredSound.trim().slice(0, 20);

  if (typeof body?.surname === "string" && body.surname.trim())
    req.surname = body.surname.trim().slice(0, 10);

  req.preferLuckyOnly = Boolean(body?.preferLuckyOnly);
  req.useOldForm = Boolean(body?.useOldForm);

  if (Array.isArray(body?.excludeNames))
    req.excludeNames = body.excludeNames
      .filter((n: unknown) => typeof n === "string")
      .slice(0, 100);

  const sortKey: SortKey =
    typeof body?.sortKey === "string" && VALID_SORTS.has(body.sortKey)
      ? body.sortKey
      : "lucky";

  return { req, sortKey };
}

export async function POST(request: Request) {
  let body: any = {};
  try {
    body = await request.json();
  } catch {
    // 空ボディでも成立させる(全条件なしで候補を出す)
  }

  const { req, sortKey } = parseRequest(body);

  try {
    const result = await generateCandidates(req, sortKey);

    // nm_search_logs へ条件を記録(Supabase 設定時のみ・失敗しても無視)
    const supabase = getSupabase();
    if (supabase) {
      supabase
        .from("nm_search_logs")
        .insert({
          request_json: req,
          result_count: result.candidates.length,
        })
        .then(({ error }) => {
          if (error) console.warn("[generate] search_log 記録失敗:", error.message);
        });
    }

    return NextResponse.json(result);
  } catch (e: any) {
    console.error("[generate] 生成に失敗:", e);
    return NextResponse.json(
      { error: `候補生成に失敗しました: ${String(e?.message ?? e)}` },
      { status: 500 }
    );
  }
}
