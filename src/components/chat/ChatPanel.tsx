"use client";

import { useEffect, useRef, useState } from "react";

export interface ChatMessage {
  sender: string;
  body: string;
}

interface ChatPanelProps {
  messages: ChatMessage[];
  onSend: (body: string) => void;
}

export default function ChatPanel({ messages, onSend }: ChatPanelProps) {
  const [tab, setTab] = useState<"chat" | "call">("chat");
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = () => {
    const v = input.trim();
    if (!v) return;
    onSend(v);
    setInput("");
  };

  return (
    <div className="flex flex-col h-full bg-white/55 border-l border-brand-soft/60">
      {/* 채팅 / 통화 선택 */}
      <div className="flex border-b border-brand-soft/60">
        {(["chat", "call"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 text-sm font-medium transition-colors ${
              tab === t
                ? "bg-brand-deep text-cream"
                : "text-brand-deep hover:bg-brand-soft/30"
            }`}
          >
            {t === "chat" ? "채팅" : "음성통화"}
          </button>
        ))}
      </div>

      {tab === "chat" ? (
        <>
          <div className="flex-1 overflow-y-auto thin-scroll p-3 space-y-2">
            {messages.length === 0 && (
              <p className="text-xs text-brand-deep/50 text-center mt-4">
                대화를 시작해 보세요.
              </p>
            )}
            {messages.map((m, i) => (
              <div key={i} className="text-sm">
                <span className="font-semibold text-brand-deep">{m.sender}</span>
                <span className="text-brand-deep/40 mx-1">·</span>
                <span className="text-ink">{m.body}</span>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <div className="p-2 border-t border-brand-soft/60 flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") send();
              }}
              placeholder="메시지 입력"
              className="flex-1 px-3 py-2 rounded-md border border-brand-deep/30 bg-white/80 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            />
            <button
              onClick={send}
              className="px-3 py-2 rounded-md text-sm font-semibold bg-brand text-cream hover:brightness-95"
            >
              전송
            </button>
          </div>
        </>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center gap-2 p-6 text-center">
          <div className="w-14 h-14 rounded-full bg-brand-soft/50 flex items-center justify-center text-2xl">
            ☎
          </div>
          <p className="text-sm font-medium text-brand-deep">음성통화</p>
          <p className="text-xs text-brand-deep/60">
            2단계에서 WebRTC로 연결됩니다. (현재 준비 중)
          </p>
        </div>
      )}
    </div>
  );
}
