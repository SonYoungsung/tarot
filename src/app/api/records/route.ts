import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { isAdminConfigured } from "@/lib/supabase/config";
import { buildRoomSummary } from "@/lib/record/serverSummary";
import { asciiRecordKey, recordFilename } from "@/lib/record/summary";

export const runtime = "nodejs";

const BUCKET = "records";

// 완료 시 기록 저장: TXT 생성 → Storage 업로드 → records insert → 다운로드 URL 반환 (Host 인증)
export async function POST(req: Request) {
  if (!isAdminConfigured()) {
    return Response.json({ error: "Supabase가 설정되지 않았습니다" }, { status: 503 });
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "로그인이 필요합니다" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const code: string = body.code;

  const admin = createAdminSupabase();
  const { data: room } = await admin
    .from("rooms")
    .select("*")
    .eq("code", code)
    .maybeSingle();
  if (!room) return Response.json({ error: "방을 찾을 수 없습니다" }, { status: 404 });
  if (room.host_id !== user.id)
    return Response.json({ error: "방의 호스트만 저장할 수 있습니다" }, { status: 403 });

  const { data: msgs } = await admin
    .from("messages")
    .select("sender_nickname, body, created_at")
    .eq("room_id", room.id)
    .order("created_at", { ascending: true });

  const { text, durationSec, startedAt } = buildRoomSummary(room, msgs ?? []);
  // Storage 키는 ASCII 안전(한글 닉네임 → code fallback), 다운로드 파일명은 한글 유지
  const storageKey = asciiRecordKey(room.guest_nickname ?? "", room.code, startedAt);
  const downloadName = recordFilename(room.guest_nickname ?? "guest", startedAt);

  const { error: upErr } = await admin.storage
    .from(BUCKET)
    .upload(storageKey, new Blob([text], { type: "text/plain;charset=utf-8" }), {
      upsert: true,
      contentType: "text/plain;charset=utf-8",
    });

  let url: string | null = null;
  if (!upErr) {
    const { data: signed } = await admin.storage
      .from(BUCKET)
      .createSignedUrl(storageKey, 60 * 60 * 24 * 7);
    url = signed?.signedUrl ?? null;
  }

  await admin.from("records").insert({
    room_id: room.id,
    host_id: room.host_id,
    guest_nickname: room.guest_nickname,
    summary_text: text,
    txt_path: upErr ? null : storageKey,
    duration_sec: durationSec,
  });

  return Response.json({
    ok: true,
    url,
    text,
    filename: downloadName,
    storageError: upErr?.message ?? null,
  });
}
