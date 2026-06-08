import Link from "next/link";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabase } from "@/lib/supabase/server";
import { formatDuration } from "@/lib/record/summary";

export default async function RecordsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <main className="min-h-dvh flex items-center justify-center bg-cream p-6">
        <p className="text-brand-deep/70 text-sm">Supabase가 설정되지 않았습니다.</p>
      </main>
    );
  }

  const supabase = await createServerSupabase();
  // RLS로 본인(host_id = auth.uid()) 기록만 조회됨
  const { data: records } = await supabase
    .from("records")
    .select("id, guest_nickname, duration_sec, created_at")
    .order("created_at", { ascending: false });

  return (
    <main className="min-h-dvh bg-cream p-6">
      <div className="max-w-2xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="font-display text-2xl font-bold text-brand-deep">리딩 기록</h1>
          <Link href="/" className="text-sm text-brand-deep underline">
            ← 대시보드
          </Link>
        </header>

        {!records || records.length === 0 ? (
          <div className="card-surface flex flex-col items-center gap-2 px-6 py-16 text-center">
            <span className="text-3xl text-brand/60" aria-hidden>
              ❦
            </span>
            <p className="text-sm text-brand-deep/70">아직 저장된 기록이 없습니다.</p>
            <p className="text-xs text-brand-deep/50">
              방을 만들어 리딩을 완료하면 여기에 기록이 쌓입니다.
            </p>
            <Link href="/" className="btn btn-ghost btn-sm mt-2">
              방 만들러 가기
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-brand-soft/60 card-surface">
            {records.map((r) => (
              <li key={r.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm font-medium text-brand-deep">
                    {r.guest_nickname || "(닉네임 없음)"}
                  </p>
                  <p className="text-xs text-brand-deep/55">
                    {new Date(r.created_at as string).toLocaleString("ko-KR")}
                  </p>
                </div>
                <span className="text-xs text-brand-deep/70 tabular-nums">
                  {formatDuration(r.duration_sec ?? 0)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
