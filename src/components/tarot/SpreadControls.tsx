"use client";

import type { SpreadCount } from "@/types";

interface SpreadControlsProps {
  spreadCount: SpreadCount;
  mainSelectedCount: number;
  additionalCount: number;
  additionalMode: boolean;
  canAddClarifier: boolean;
  onSetCount: (c: SpreadCount) => void;
  onAddClarifier: () => void;
  onReset: () => void;
}

export default function SpreadControls({
  spreadCount,
  mainSelectedCount,
  additionalCount,
  additionalMode,
  canAddClarifier,
  onSetCount,
  onAddClarifier,
  onReset,
}: SpreadControlsProps) {
  const base =
    "px-3 py-1.5 rounded-md text-sm font-medium transition-colors border";
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex rounded-md overflow-hidden border border-brand-deep/30">
        {([6, 10] as SpreadCount[]).map((c) => (
          <button
            key={c}
            onClick={() => onSetCount(c)}
            className={`px-3 py-1.5 text-sm font-medium transition-colors ${
              spreadCount === c
                ? "bg-brand-deep text-cream"
                : "bg-cream text-brand-deep hover:bg-brand-soft/40"
            }`}
          >
            {c}장
          </button>
        ))}
      </div>

      <span className="text-xs text-brand-deep/70 tabular-nums">
        {mainSelectedCount}/{spreadCount}
        {additionalCount > 0 ? ` (+${additionalCount})` : ""}
      </span>

      <button
        onClick={onAddClarifier}
        disabled={!canAddClarifier}
        className={`${base} ${
          additionalMode
            ? "bg-brand text-cream border-brand"
            : "bg-cream text-brand-deep border-brand-deep/30 hover:bg-brand-soft/40"
        } disabled:opacity-40 disabled:cursor-not-allowed`}
      >
        {additionalMode ? "카드 선택…" : "추가 카드"}
      </button>

      <button
        onClick={onReset}
        className={`${base} bg-cream text-brand-deep border-brand-deep/30 hover:bg-brand-soft/40`}
      >
        리셋
      </button>
    </div>
  );
}
