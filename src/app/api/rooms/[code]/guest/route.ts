import { createAdminSupabase } from "@/lib/supabase/admin";
import { isAdminConfigured } from "@/lib/supabase/config";
import { rowToRoomState } from "@/lib/room/types";

export const runtime = "nodejs";

type Params = { params: Promise<{ code: string }> };

// 게스트(무인증) 액션: join(닉네임) / pick(카드 선택). service-role 대행 + 검증.
export async function POST(req: Request, { params }: Params) {
  if (!isAdminConfigured()) {
    return Response.json({ error: "Supabase가 설정되지 않았습니다" }, { status: 503 });
  }
  const { code } = await params;
  const admin = createAdminSupabase();

  const { data: room } = await admin
    .from("rooms")
    .select("*")
    .eq("code", code)
    .maybeSingle();
  if (!room) return Response.json({ error: "방을 찾을 수 없습니다" }, { status: 404 });

  const body = await req.json().catch(() => ({}));

  if (body.action === "join") {
    const nickname = String(body.nickname ?? "").slice(0, 40);
    const { data, error } = await admin
      .from("rooms")
      .update({ guest_nickname: nickname })
      .eq("code", code)
      .select("*")
      .single();
    if (error) return Response.json({ error: error.message }, { status: 500 });
    return Response.json({ room: rowToRoomState(data) });
  }

  if (body.action === "pick") {
    if (room.status !== "active") {
      return Response.json(
        { error: "아직 시작 전이거나 이미 완료된 세션입니다" },
        { status: 400 },
      );
    }
    const selected: number[] = Array.isArray(room.selected) ? room.selected : [];
    const additional: number[] = Array.isArray(room.additional) ? room.additional : [];
    const slot = Number(body.slot);
    if (!Number.isInteger(slot) || slot < 0 || slot > 77) {
      return Response.json({ error: "잘못된 카드입니다" }, { status: 400 });
    }
    if (selected.includes(slot) || additional.includes(slot)) {
      return Response.json({ error: "이미 선택된 카드입니다" }, { status: 400 });
    }
    const spreadCount = room.spread_count === 10 ? 10 : 6;

    let patch: Record<string, unknown>;
    if (body.mode === "additional") {
      if (selected.length < spreadCount)
        return Response.json({ error: "메인 카드를 먼저 모두 선택하세요" }, { status: 400 });
      if (additional.length >= 5)
        return Response.json({ error: "추가 카드는 최대 5장입니다" }, { status: 400 });
      patch = { additional: [...additional, slot] };
    } else {
      if (selected.length >= spreadCount)
        return Response.json({ error: "메인 카드 선택이 완료되었습니다" }, { status: 400 });
      patch = { selected: [...selected, slot] };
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

  return Response.json({ error: "알 수 없는 action" }, { status: 400 });
}
