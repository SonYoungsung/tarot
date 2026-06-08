import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createServerSupabase } from "@/lib/supabase/server";
import RoomSession from "@/components/session/RoomSession";

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-cream p-6">
      <p className="text-brand-deep/70 text-sm text-center max-w-md">{children}</p>
    </main>
  );
}

export default async function RoomPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  if (!isSupabaseConfigured()) {
    return (
      <Notice>
        Supabase가 설정되지 않아 실시간 방을 열 수 없습니다. <code>SETUP.md</code>를
        참고하세요.
      </Notice>
    );
  }

  const admin = createAdminSupabase();
  const { data: room } = await admin
    .from("rooms")
    .select("host_id")
    .eq("code", code)
    .maybeSingle();

  if (!room) {
    return <Notice>존재하지 않는 방입니다. 링크를 다시 확인해 주세요.</Notice>;
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const role = user && user.id === room.host_id ? "host" : "guest";

  return <RoomSession code={code} role={role} />;
}
