import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isAdminConfigured } from "@/lib/supabase/config";
import { generateSeed } from "@/lib/room/code";
import { rowToRoomState } from "@/lib/room/types";

export const runtime = "nodejs";

type Params = { params: Promise<{ code: string }> };

// 방 상태 조회 (공개)
export async function GET(_req: Request, { params }: Params) {
  if (!isAdminConfigured()) {
    return Response.json({ error: "Supabase가 설정되지 않았습니다" }, { status: 503 });
  }
  const { code } = await params;
  const admin = createAdminSupabase();
  const { data, error } = await admin
    .from("rooms")
    .select("*")
    .eq("code", code)
    .maybeSingle();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (!data) return Response.json({ error: "방을 찾을 수 없습니다" }, { status: 404 });
  return Response.json({ room: rowToRoomState(data) });
}

// 호스트 액션: start / complete / reset / setCount (인증 + 소유 검증)
export async function PATCH(req: Request, { params }: Params) {
  if (!isAdminConfigured()) {
    return Response.json({ error: "Supabase가 설정되지 않았습니다" }, { status: 503 });
  }
  const { code } = await params;

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "로그인이 필요합니다" }, { status: 401 });

  const admin = createAdminSupabase();
  const { data: room } = await admin
    .from("rooms")
    .select("*")
    .eq("code", code)
    .maybeSingle();
  if (!room) return Response.json({ error: "방을 찾을 수 없습니다" }, { status: 404 });
  if (room.host_id !== user.id)
    return Response.json({ error: "방의 호스트만 제어할 수 있습니다" }, { status: 403 });

  const body = await req.json().catch(() => ({}));
  const action: string = body.action;
  let patch: Record<string, unknown>;

  switch (action) {
    case "start":
      patch = { status: "active", started_at: new Date().toISOString() };
      break;
    case "complete":
      patch = { status: "completed", completed_at: new Date().toISOString() };
      break;
    case "reset":
      patch = {
        status: "waiting",
        seed: generateSeed(),
        selected: [],
        additional: [],
        started_at: null,
        completed_at: null,
      };
      break;
    case "setCount":
      patch = {
        spread_count: body.spreadCount === 10 ? 10 : 6,
        selected: [],
        additional: [],
      };
      break;
    default:
      return Response.json({ error: "알 수 없는 action" }, { status: 400 });
  }

  const { data, error } = await admin
    .from("rooms")
    .update(patch)
    .eq("code", code)
    .select("*")
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ room: rowToRoomState(data) });
}
