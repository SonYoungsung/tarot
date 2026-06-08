import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createServerSupabase } from "@/lib/supabase/server";
import HostDashboard from "@/components/host/HostDashboard";

export default async function Home() {
  if (!isSupabaseConfigured()) {
    return (
      <main className="min-h-screen bg-cream flex items-center justify-center p-6">
        <div className="max-w-md text-center">
          <h1 className="font-display text-2xl font-bold text-brand-deep mb-2">
            규은 타로
          </h1>
          <p className="text-sm text-brand-deep/70 mb-4">
            아직 Supabase가 설정되지 않았습니다. <code>SETUP.md</code>를 참고해
            <code> .env.local</code>에 키를 넣으면 실시간 공유·로그인·기록 저장이
            활성화됩니다.
          </p>
          <a
            href="/local"
            className="inline-block px-4 py-2 rounded-md bg-brand-deep text-cream text-sm font-semibold"
          >
            로컬 데모 열기
          </a>
        </div>
      </main>
    );
  }

  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return <HostDashboard email={user?.email ?? ""} />;
}
