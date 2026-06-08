import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isAdminConfigured } from "@/lib/supabase/config";
import { generateCode, generateSeed } from "@/lib/room/code";
import { rowToRoomState } from "@/lib/room/types";

export const runtime = "nodejs";

// 방 생성 (Host 인증 필요)
export async function POST(req: Request) {
  if (!isAdminConfigured()) {
    return Response.json({ error: "Supabase가 설정되지 않았습니다" }, { status: 503 });
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return Response.json({ error: "로그인이 필요합니다" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const hostNickname: string | null = body.hostNickname ?? null;
  const spreadCount = body.spreadCount === 10 ? 10 : 6;

  const admin = createAdminSupabase();

  // 유니크 코드 확보
  let code = generateCode();
  for (let i = 0; i < 5; i++) {
    const { data } = await admin
      .from("rooms")
      .select("code")
      .eq("code", code)
      .maybeSingle();
    if (!data) break;
    code = generateCode();
  }

  const { data, error } = await admin
    .from("rooms")
    .insert({
      code,
      host_id: user.id,
      host_nickname: hostNickname,
      status: "waiting",
      seed: generateSeed(),
      spread_count: spreadCount,
      selected: [],
      additional: [],
    })
    .select("*")
    .single();

  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ room: rowToRoomState(data) });
}
