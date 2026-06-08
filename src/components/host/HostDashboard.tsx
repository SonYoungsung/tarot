"use client";

import { useState } from "react";

export default function HostDashboard({ email }: { email: string }) {
  const [code, setCode] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const link = code ? `${typeof window !== "undefined" ? window.location.origin : ""}/room/${code}` : "";

  async function createRoom() {
    setCreating(true);
    setError(null);
    setCopied(false);
    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "방 생성 실패");
      setCode(data.room.code);
    } catch (e) {
      setError(e instanceof Error ? e.message : "오류");
    } finally {
      setCreating(false);
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <main className="min-h-screen bg-cream p-6 flex flex-col items-center">
      <div className="w-full max-w-lg">
        <header className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-2xl font-bold text-brand-deep">규은 타로</h1>
            <p className="text-xs text-brand-deep/50">GYUEUN TOROT · 호스트</p>
          </div>
          <div className="flex items-center gap-3 text-xs text-brand-deep/60">
            <span>{email}</span>
            <form action="/auth/signout" method="post">
              <button className="underline hover:text-brand-deep">로그아웃</button>
            </form>
          </div>
        </header>

        <section className="rounded-xl border border-brand-soft bg-white/60 p-6">
          <h2 className="font-display text-lg font-semibold text-brand-deep mb-2">
            새 리딩 방 만들기
          </h2>
          <p className="text-sm text-brand-deep/70 mb-4">
            방을 만들고 링크를 내담자에게 보내면, 함께 같은 화면에서 타로를 봅니다.
          </p>

          <button
            onClick={createRoom}
            disabled={creating}
            className="px-4 py-2 rounded-md text-sm font-semibold bg-brand-deep text-cream hover:brightness-110 disabled:opacity-50"
          >
            {creating ? "생성 중…" : "방 만들기"}
          </button>
          {error && <p className="text-sm text-red-600 mt-2">{error}</p>}

          {code && (
            <div className="mt-5 space-y-2">
              <label className="text-xs text-brand-deep/60">공유 링크</label>
              <div className="flex gap-2">
                <input
                  readOnly
                  value={link}
                  className="flex-1 px-3 py-2 rounded-md border border-brand-deep/30 bg-white/80 text-sm"
                />
                <button
                  onClick={copy}
                  className="px-3 py-2 rounded-md text-sm font-medium bg-brand text-cream hover:brightness-95 shrink-0"
                >
                  {copied ? "복사됨" : "복사"}
                </button>
              </div>
              <a
                href={`/room/${code}`}
                className="inline-block mt-1 text-sm font-semibold text-brand-deep underline"
              >
                내가 방으로 입장 →
              </a>
            </div>
          )}
        </section>

        <div className="mt-4 flex gap-4 text-sm">
          <a href="/records" className="text-brand-deep underline">
            리딩 기록 보기
          </a>
          <a href="/local" className="text-brand-deep/60 underline">
            로컬 데모
          </a>
        </div>
      </div>
    </main>
  );
}
