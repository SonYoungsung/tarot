"use client";

import Timer from "./Timer";

interface ControlBarProps {
  started: boolean;
  completed: boolean;
  startedAt: number | null;
  completedAt: number | null;
  onStart: () => void;
  onComplete: () => void;
}

export default function ControlBar({
  started,
  completed,
  startedAt,
  completedAt,
  onStart,
  onComplete,
}: ControlBarProps) {
  return (
    <div className="flex items-center gap-3">
      <Timer
        startedAt={startedAt}
        completedAt={completedAt}
        running={started && !completed}
      />
      <button
        onClick={onStart}
        disabled={started}
        className="px-4 py-1.5 rounded-md text-sm font-semibold bg-brand text-cream hover:brightness-95 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        시작
      </button>
      <button
        onClick={onComplete}
        disabled={!started || completed}
        className="px-4 py-1.5 rounded-md text-sm font-semibold bg-brand-deep text-cream hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        완료
      </button>
    </div>
  );
}
