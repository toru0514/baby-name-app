import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Supabase の環境変数が揃っている場合のみクライアントを生成する。
// このアプリでは Supabase はサーバー側(API route)でのみ利用するため、
// service_role キーをブラウザへ露出させないよう NEXT_PUBLIC_ 前缀は付けない。
// termcast-app と同じ SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY を共有できる。
// 未設定の場合は null を返し、呼び出し側はローカルデータにフォールバックする。

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let cached: SupabaseClient | null | undefined;

export function getSupabase(): SupabaseClient | null {
  if (cached !== undefined) return cached;
  if (url && key) {
    cached = createClient(url, key, {
      auth: { persistSession: false },
    });
  } else {
    cached = null;
  }
  return cached;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(url && key);
}
