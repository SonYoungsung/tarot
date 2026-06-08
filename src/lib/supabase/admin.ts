import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./config";

/**
 * service-role 클라이언트 — **서버 전용**. RLS를 우회하므로 절대 클라이언트 번들에 포함 금지.
 * Guest(무인증) 쓰기 대행, 기록 저장(Storage/records)에 사용.
 */
export function createAdminSupabase() {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  return createClient(SUPABASE_URL, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
