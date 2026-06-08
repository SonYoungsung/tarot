"use client";

import { useState } from "react";

interface CompleteDialogProps {
  open: boolean;
  initialNickname: string;
  getPreview: (nickname: string) => string;
  onDownload: (nickname: string) => void;
  onClose: () => void;
}

export default function CompleteDialog({
  open,
  initialNickname,
  getPreview,
  onDownload,
  onClose,
}: CompleteDialogProps) {
  const [nickname, setNickname] = useState(initialNickname);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg bg-cream rounded-xl shadow-2xl border border-brand-soft p-5 max-h-[90vh] flex flex-col">
        <h2 className="font-display text-xl font-semibold text-brand-deep mb-3">
          리딩 완료 · 기록 저장
        </h2>

        <label className="text-sm text-brand-deep/80 mb-1">닉네임</label>
        <input
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="내담자 닉네임"
          className="mb-3 px-3 py-2 rounded-md border border-brand-deep/30 bg-white/70 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
        />

        <label className="text-sm text-brand-deep/80 mb-1">요약 미리보기</label>
        <textarea
          readOnly
          value={getPreview(nickname)}
          className="flex-1 min-h-48 mb-4 px-3 py-2 rounded-md border border-brand-deep/20 bg-white/60 text-xs font-mono thin-scroll resize-none"
        />

        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-md text-sm font-medium bg-cream border border-brand-deep/30 text-brand-deep hover:bg-brand-soft/40"
          >
            닫기
          </button>
          <button
            onClick={() => onDownload(nickname)}
            className="px-4 py-2 rounded-md text-sm font-semibold bg-brand-deep text-cream hover:brightness-110"
          >
            TXT 다운로드
          </button>
        </div>
      </div>
    </div>
  );
}
