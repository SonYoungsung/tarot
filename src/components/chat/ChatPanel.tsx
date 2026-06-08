"use client";

import { useEffect, useRef, useState } from "react";
import type { CallState } from "@/hooks/useVoiceCall";

export interface ChatMessage {
  sender: string;
  body: string;
}

export interface VoiceControls {
  callState: CallState;
  muted: boolean;
  error: string | null;
  startCall: () => void;
  acceptCall: () => void;
  declineCall: () => void;
  hangUp: () => void;
  toggleMute: () => void;
}

interface ChatPanelProps {
  messages: ChatMessage[];
  onSend: (body: string) => void;
  /** 없으면 통화 탭은 "준비 중" 안내만 표시 (로컬 데모용) */
  voice?: VoiceControls;
}

const CALL_LABEL: Record<CallState, string> = {
  idle: "음성통화",
  calling: "발신 중",
  ringing: "수신 중",
  connected: "통화 중",
};

export default function ChatPanel({ messages, onSend, voice }: ChatPanelProps) {
  const [tab, setTab] = useState<"chat" | "call">("chat");
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const active = voice && voice.callState !== "idle";
  // 수신 전화가 오면 통화 탭으로 자동 전환
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (voice?.callState === "ringing") setTab("call");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [voice?.callState]);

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
            <span className="inline-flex items-center gap-1.5">
              {t === "chat" ? "채팅" : "음성통화"}
              {t === "call" && active && (
                <span
                  className={`h-2 w-2 rounded-full ${
                    voice!.callState === "ringing"
                      ? "bg-red-500 animate-pulse"
                      : "bg-brand"
                  }`}
                  aria-hidden
                />
              )}
            </span>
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
              className="field flex-1"
            />
            <button onClick={send} className="btn btn-secondary">
              전송
            </button>
          </div>
        </>
      ) : voice ? (
        <CallTab voice={voice} />
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center gap-2 p-6 text-center">
          <div className="w-14 h-14 rounded-full bg-brand-soft/50 flex items-center justify-center text-2xl">
            ☎
          </div>
          <p className="text-sm font-medium text-brand-deep">음성통화</p>
          <p className="text-xs text-brand-deep/60">
            실시간 방에서만 사용할 수 있습니다.
          </p>
        </div>
      )}
    </div>
  );
}

function CallTab({ voice }: { voice: VoiceControls }) {
  const { callState, muted, error } = voice;

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-4 p-6 text-center">
      <div
        className={`w-16 h-16 rounded-full flex items-center justify-center text-3xl ${
          callState === "connected"
            ? "bg-brand text-cream"
            : "bg-brand-soft/50 text-brand-deep"
        } ${callState === "ringing" || callState === "calling" ? "animate-pulse" : ""}`}
      >
        ☎
      </div>

      <p className="text-sm font-semibold text-brand-deep">{CALL_LABEL[callState]}</p>

      {callState === "idle" && (
        <p className="text-xs text-brand-deep/60">
          버튼을 누르면 상대에게 통화를 겁니다.
        </p>
      )}
      {callState === "calling" && (
        <p className="text-xs text-brand-deep/60">상대의 응답을 기다리는 중…</p>
      )}
      {error && <p className="text-xs text-red-600">{error}</p>}

      {/* 컨트롤 */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {callState === "idle" && (
          <button onClick={voice.startCall} className="btn btn-secondary">
            통화 시작
          </button>
        )}

        {callState === "ringing" && (
          <>
            <button onClick={voice.acceptCall} className="btn btn-secondary">
              수락
            </button>
            <button onClick={voice.declineCall} className="btn btn-ghost">
              거절
            </button>
          </>
        )}

        {callState === "calling" && (
          <button onClick={voice.hangUp} className="btn btn-ghost">
            취소
          </button>
        )}

        {callState === "connected" && (
          <>
            <button onClick={voice.toggleMute} className="btn btn-ghost">
              {muted ? "음소거 해제" : "음소거"}
            </button>
            <button
              onClick={voice.hangUp}
              className="btn bg-red-600 text-white hover:brightness-110"
            >
              통화 종료
            </button>
          </>
        )}
      </div>
    </div>
  );
}
