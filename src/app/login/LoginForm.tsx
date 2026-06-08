"use client";

import { useState } from "react";
import { createBrowserSupabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function LoginForm({ redirect }: { redirect: string }) {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const configured = isSupabaseConfigured();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const supabase = createBrowserSupabase();
      const emailRedirectTo = `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(
        redirect,
      )}`;
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo },
      });
      if (error) throw error;
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "전송 실패");
    } finally {
      setLoading(false);
    }
  }

  if (!configured) {
    return (
      <div className="rounded-lg border border-brand-soft bg-white/60 p-4 text-sm text-brand-deep/80">
        Supabase가 아직 설정되지 않았습니다. <code>.env.local</code>에 키를 넣고
        <code> SETUP.md</code>를 참고하세요. 그동안{" "}
        <a href="/local" className="underline text-brand-deep font-medium">
          로컬 데모
        </a>
        를 사용할 수 있습니다.
      </div>
    );
  }

  if (sent) {
    return (
      <div className="rounded-lg border border-brand-soft bg-white/60 p-4 text-sm text-brand-deep">
        <b>{email}</b> 으로 로그인 링크를 보냈습니다. 메일함을 확인해 링크를
        클릭하면 로그인됩니다.
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="이메일 주소"
        className="px-3 py-2 rounded-md border border-brand-deep/30 bg-white/80 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="px-4 py-2 rounded-md text-sm font-semibold bg-brand-deep text-cream hover:brightness-110 disabled:opacity-50"
      >
        {loading ? "전송 중…" : "로그인 링크 받기"}
      </button>
    </form>
  );
}
