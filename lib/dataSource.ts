import type { NameSeed } from "@/lib/data/nameSeeds";
import { NAME_SEEDS } from "@/lib/data/nameSeeds";
import { getSupabase } from "@/lib/supabase";

export type DataSource = "supabase" | "local";

/**
 * 名前候補シードを取得する。
 * Supabase が設定されていれば nm_name_seeds から、なければローカルの内蔵データから。
 * 取得に失敗した場合もローカルにフォールバックする(個人ツールとして落とさない方針)。
 */
export async function fetchNameSeeds(): Promise<{
  seeds: NameSeed[];
  source: DataSource;
}> {
  const supabase = getSupabase();
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("nm_name_seeds")
        .select("name, reading, gender, season_tags, image_tags, meaning");
      if (error) throw error;
      if (data && data.length > 0) {
        const seeds: NameSeed[] = data.map((row: any) => ({
          name: row.name,
          reading: row.reading,
          gender: row.gender,
          seasonTags: row.season_tags ?? [],
          imageTags: row.image_tags ?? [],
          meaning: row.meaning ?? "",
        }));
        return { seeds, source: "supabase" };
      }
    } catch (e) {
      console.warn("[dataSource] Supabase 取得に失敗。ローカルにフォールバック:", e);
    }
  }
  return { seeds: NAME_SEEDS, source: "local" };
}
