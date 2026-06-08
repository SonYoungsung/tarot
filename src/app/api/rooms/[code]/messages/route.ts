import { createAdminSupabase } from "@/lib/supabase/admin";
import { isAdminConfigured } from "@/lib/supabase/config";

export const runtime = "nodejs";

type Params = { params: Promise<{ code: string }> };

// 채팅 메시지 영속 (실시간 표시는 broadcast가 담당, 여기선 기록용 저장)
export async function POST(req: Request, { params }: Params) {
  if (!isAdminConfigured()) {
    return Response.json({ error: "Supabase가 설정되지 않았습니다" }, { status: 503 });
  }
  const { code } = await params;
  const admin = createAdminSupabase();

  const { data: room } = await admin
    .from("rooms")
    .select("id")
    .eq("code", code)
    .maybeSingle();
  if (!room) return Response.json({ error: "방을 찾을 수 없습니다" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const { error } = await admin.from("messages").insert({
    room_id: room.id,
    sender_role: body.role === "host" ? "host" : "guest",
    sender_nickname: String(body.nickname ?? "").slice(0, 40),
    body: String(body.body ?? "").slice(0, 2000),
  });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
