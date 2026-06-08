"use client";

import { useEffect, useState } from "react";

interface TimerProps {
  startedAt: number | null;
  completedAt: number | null;
  running: boolean;
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function Timer({ startedAt, completedAt, running }: TimerProps) {
  // now는 콜백(setTimeout/setInterval) 안에서만 갱신 — 렌더 중 Date.now() 호출 금지(purity) +
  // effect 본문 동기 setState 금지(set-state-in-effect) 두 규칙을 모두 만족.
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (!running) return;
    const update = () => setNow(Date.now());
    const first = setTimeout(update, 0);
    const id = setInterval(update, 500);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [running]);

  const end = completedAt ?? now;
  const elapsed =
    startedAt && end ? Math.max(0, Math.floor((end - startedAt) / 1000)) : 0;

  return (
    <span
      className={`font-mono tabular-nums text-lg font-semibold ${
        running ? "text-brand-deep" : "text-brand-deep/50"
      }`}
      aria-label="세션 경과 시간"
    >
      {fmt(elapsed)}
    </span>
  );
}
