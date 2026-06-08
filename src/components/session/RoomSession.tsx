"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Role } from "@/lib/room/types";
import type { SpreadCount } from "@/types";
import { DECK, DECK_SIZE } from "@/lib/tarot/deck";
import { shuffledOrder } from "@/lib/tarot/shuffle";
import { getPositions, MAX_ADDITIONAL } from "@/lib/tarot/celtic";
import { downloadTxt } from "@/lib/record/summary";
import { useRoom } from "@/hooks/useRoom";
import { useVoiceCall } from "@/hooks/useVoiceCall";

import CardSpread from "@/components/tarot/CardSpread";
import CelticCrossBoard from "@/components/tarot/CelticCrossBoard";
import ControlBar from "@/components/session/ControlBar";
import Timer from "@/components/session/Timer";
import ChatPanel from "@/components/chat/ChatPanel";

/* ──────────────── 게스트 닉네임 게이트 ──────────────── */
function NicknameGate({ code, onDone }: { code: string; onDone: (n: string) => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    const nick = name.trim();
    if (!nick) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/rooms/${code}/guest`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "join", nickname: nick }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error ?? "입장 실패");
      }
      onDone(nick);
    } catch (e) {
      setError(e instanceof Error ? e.message : "오류");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-dvh flex items-center justify-center bg-cream p-4">
      <form onSubmit={join} className="w-full max-w-sm flex flex-col gap-3">
        <div className="text-center mb-2">
          <h1 className="font-display text-2xl font-bold text-brand-deep">규은 타로</h1>
          <p className="text-xs text-brand-deep/50 mt-1">함께 보는 타로 리딩 · 입장</p>
        </div>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="닉네임을 입력하세요"
          autoFocus
          maxLength={20}
          className="field"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn btn-primary">
          {busy ? "입장 중…" : "입장하기"}
        </button>
      </form>
    </main>
  );
}

/* ──────────────── 기록 모달 (호스트) ──────────────── */
function RecordModal({
  text,
  url,
  filename,
  saving,
  onClose,
}: {
  text: string | null;
  url: string | null;
  filename: string;
  saving: boolean;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg bg-cream rounded-xl shadow-2xl border border-brand-soft p-5 max-h-[90vh] flex flex-col">
        <h2 className="font-display text-xl font-semibold text-brand-deep mb-3">
          리딩 완료 · 기록 저장
        </h2>
        {saving ? (
          <div className="flex flex-col items-center gap-3 py-10">
            <div className="spinner" aria-hidden />
            <p className="text-sm text-brand-deep/70">기록 저장 중…</p>
          </div>
        ) : (
          <>
            <textarea
              readOnly
              value={text ?? ""}
              className="flex-1 min-h-48 mb-4 px-3 py-2 rounded-md border border-brand-deep/20 bg-white/60 text-xs font-mono thin-scroll resize-none"
            />
            <div className="flex justify-end gap-2">
              <button onClick={onClose} className="btn btn-ghost">
                닫기
              </button>
              {url && (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary"
                >
                  서버 링크
                </a>
              )}
              <button
                onClick={() => text && downloadTxt(filename || "reading.txt", text)}
                className="btn btn-primary"
              >
                TXT 다운로드
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ──────────────── 동기화 세션 본체 ──────────────── */
function RoomInner({ code, role, nickname }: { code: string; role: Role; nickname: string }) {
  const { state, messages, partners, error, loading, start, complete, reset, setCount, pick, sendChat } =
    useRoom(code, role, nickname);

  const [additionalMode, setAdditionalMode] = useState(false);
  const [record, setRecord] = useState<{
    text: string | null;
    url: string | null;
    filename: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);
  // 모바일에서만 쓰는 채팅 바텀시트 (데스크탑은 사이드패널 상시 노출)
  const [chatOpen, setChatOpen] = useState(false);
  const [chatSeen, setChatSeen] = useState(0);

  // 음성통화 (WebRTC) — 원격 오디오는 단일 <audio>로 재생
  const voice = useVoiceCall(code, role);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    const el = remoteAudioRef.current;
    if (el && el.srcObject !== voice.remoteStream) {
      el.srcObject = voice.remoteStream;
    }
  }, [voice.remoteStream]);

  const order = useMemo(
    () => (state ? shuffledOrder(DECK_SIZE, state.seed) : []),
    [state?.seed], // eslint-disable-line react-hooks/exhaustive-deps
  );

  if (loading) {
    return <CenterNote spinner>방을 불러오는 중…</CenterNote>;
  }
  if (error || !state) {
    return <CenterNote retry>{error ?? "방을 찾을 수 없습니다."}</CenterNote>;
  }

  const positions = getPositions(state.spreadCount);
  const usedSlots = new Set<number>([...state.selected, ...state.additional]);
  const mainCards = positions.map((_, i) =>
    i < state.selected.length ? DECK[order[state.selected[i]]] : null,
  );
  const additionalCards = state.additional.map((s) => DECK[order[s]]);

  const started = state.status === "active";
  const completed = state.status === "completed";
  const mainComplete = state.selected.length === state.spreadCount;
  const startedAtMs = state.startedAt ? Date.parse(state.startedAt) : null;
  const completedAtMs = state.completedAt ? Date.parse(state.completedAt) : null;
  const isHost = role === "host";
  const isGuest = role === "guest";
  // 프로덕션은 게스트(내담자) 전용. 개발 모드에선 호스트도 직접 뽑을 수 있게 허용(혼자 테스트용).
  const isDev = process.env.NODE_ENV !== "production";
  const canSelect = isGuest || isDev;

  const canPick =
    canSelect &&
    started &&
    !completed &&
    (additionalMode
      ? state.additional.length < MAX_ADDITIONAL
      : state.selected.length < state.spreadCount);
  const canAddClarifier =
    canSelect && started && !completed && mainComplete && state.additional.length < MAX_ADDITIONAL;

  function handlePick(slot: number) {
    if (!canPick || usedSlots.has(slot)) return;
    pick(slot, additionalMode ? "additional" : "main").catch(() => {});
    if (additionalMode) setAdditionalMode(false);
  }

  async function hostComplete() {
    await complete().catch(() => {});
    setRecord({ text: null, url: null, filename: "" });
    setSaving(true);
    try {
      const res = await fetch("/api/records", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      setRecord({
        text: res.ok ? data.text : `기록 저장 실패: ${data.error}`,
        url: res.ok ? data.url : null,
        filename: res.ok ? (data.filename ?? "") : "",
      });
    } catch {
      setRecord({ text: "기록 저장 중 오류가 발생했습니다.", url: null, filename: "" });
    } finally {
      setSaving(false);
    }
  }

  // 상태 안내
  let status = "";
  if (!started && !completed)
    status = isHost ? "‘시작’을 누르면 타이머가 시작됩니다." : "호스트가 시작하기를 기다리는 중…";
  else if (completed) status = "리딩이 완료되었습니다.";
  else if (isGuest && additionalMode) status = "추가 카드를 1장 선택하세요.";
  else if (!mainComplete)
    status = isGuest
      ? `카드를 ${state.spreadCount - state.selected.length}장 선택하세요.`
      : `내담자가 카드를 고르는 중… (${state.selected.length}/${state.spreadCount})`;
  else status = "메인 카드 완료" + (isGuest ? " — 추가 카드를 더 뽑을 수 있어요." : "");

  const partnerOnline = partners.some((p) => p.role !== role);
  const chatMessages = messages.map((m) => ({ sender: m.nickname, body: m.body }));
  const unread = chatOpen ? 0 : Math.max(0, messages.length - chatSeen);
  function openChat() {
    setChatSeen(messages.length);
    setChatOpen(true);
  }

  return (
    <div className="h-dvh flex flex-col bg-cream">
      {/* 헤더 */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-brand-soft/60 bg-cream/90 backdrop-blur">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="font-display text-lg font-bold text-brand-deep leading-none">
            규은 타로
            <span className="ml-2 text-[10px] font-normal text-brand-deep/50">
              {isHost ? "호스트" : "내담자"} · {partnerOnline ? "상대 접속중" : "상대 대기중"}
              {isDev && isHost ? " · DEV 선택허용" : ""}
            </span>
          </div>

          {isHost && (
            <div className="flex items-center gap-2">
              <div className="flex rounded-md overflow-hidden border border-brand-deep/30">
                {([6, 10] as SpreadCount[]).map((c) => (
                  <button
                    key={c}
                    onClick={() => setCount(c)}
                    className={`px-3 py-1.5 text-sm font-medium ${
                      state.spreadCount === c
                        ? "bg-brand-deep text-cream"
                        : "bg-cream text-brand-deep hover:bg-brand-soft/40"
                    }`}
                  >
                    {c}장
                  </button>
                ))}
              </div>
              <button onClick={() => reset()} className="btn btn-ghost btn-sm">
                리셋
              </button>
            </div>
          )}

          <span className="text-xs text-brand-deep/70 tabular-nums">
            {state.selected.length}/{state.spreadCount}
            {state.additional.length > 0 ? ` (+${state.additional.length})` : ""}
          </span>

          {canSelect && (
            <button
              onClick={() => setAdditionalMode((m) => !m)}
              disabled={!canAddClarifier}
              className={`px-3 py-1.5 rounded-md text-sm font-medium border ${
                additionalMode
                  ? "bg-brand text-cream border-brand"
                  : "bg-cream text-brand-deep border-brand-deep/30 hover:bg-brand-soft/40"
              } disabled:opacity-40 disabled:cursor-not-allowed`}
            >
              {additionalMode ? "카드 선택…" : "추가 카드"}
            </button>
          )}
        </div>

        {isHost ? (
          <ControlBar
            started={started}
            completed={completed}
            startedAt={startedAtMs}
            completedAt={completedAtMs}
            onStart={() => start()}
            onComplete={hostComplete}
          />
        ) : (
          <Timer startedAt={startedAtMs} completedAt={completedAtMs} running={started && !completed} />
        )}
      </header>

      {/* 본문 */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0">
        <section className="relative flex-1 min-w-0 flex flex-col overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-center bg-no-repeat opacity-[0.08]"
            style={{ backgroundImage: "url(/brand/logo.png)", backgroundSize: "min(55%, 460px)" }}
          />
          <div className="relative flex-1 overflow-y-auto thin-scroll px-4 pt-3 pb-6 flex flex-col">
            <p className="text-center text-sm text-brand-deep/70 mb-3">{status}</p>
            <div className="flex-1 flex items-start justify-center">
              <CelticCrossBoard
                spreadCount={state.spreadCount}
                cards={mainCards}
                additional={additionalCards}
              />
            </div>
          </div>
          <div className="relative border-t border-brand-soft/60 bg-cream/70">
            <CardSpread
              order={order}
              usedSlots={usedSlots}
              canPick={canPick}
              onPick={handlePick}
            />
          </div>
        </section>

        {/* 데스크탑: 우측 사이드 채팅 (상시 노출) */}
        <aside className="hidden md:block md:w-80 lg:w-96 shrink-0">
          <ChatPanel messages={chatMessages} onSend={(b) => sendChat(b)} voice={voice} />
        </aside>
      </div>

      {/* 모바일: 채팅 토글 버튼 (우하단 플로팅) */}
      <button
        onClick={openChat}
        aria-label={voice.callState === "ringing" ? "수신 전화 열기" : "채팅 열기"}
        className="md:hidden fixed bottom-4 right-4 z-30 mb-[env(safe-area-inset-bottom)] flex items-center gap-2 rounded-full bg-brand-deep px-4 py-3 text-sm font-semibold text-cream shadow-lg active:brightness-95"
      >
        {voice.callState === "ringing" ? "통화 수신" : "채팅"}
        {voice.callState === "ringing" ? (
          <span className="h-2.5 w-2.5 rounded-full bg-red-500 animate-pulse" aria-hidden />
        ) : voice.callState === "connected" ? (
          <span className="h-2.5 w-2.5 rounded-full bg-brand" aria-hidden />
        ) : unread > 0 ? (
          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>

      {/* 모바일: 채팅 바텀시트 */}
      {chatOpen && (
        <div className="md:hidden fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-black/30"
            onClick={() => setChatOpen(false)}
            aria-hidden
          />
          <div className="absolute inset-x-0 bottom-0 flex h-[72dvh] flex-col rounded-t-2xl bg-cream shadow-2xl">
            <div className="flex items-center justify-between border-b border-brand-soft/60 px-4 py-2.5">
              <span className="font-display text-sm font-semibold text-brand-deep">
                채팅 · {partnerOnline ? "상대 접속중" : "상대 대기중"}
              </span>
              <button
                onClick={() => setChatOpen(false)}
                className="text-sm font-medium text-brand-deep/70 hover:text-brand-deep"
              >
                닫기
              </button>
            </div>
            <div className="min-h-0 flex-1 pb-safe">
              <ChatPanel messages={chatMessages} onSend={(b) => sendChat(b)} voice={voice} />
            </div>
          </div>
        </div>
      )}

      {record !== null && (
        <RecordModal
          text={record.text}
          url={record.url}
          filename={record.filename}
          saving={saving}
          onClose={() => setRecord(null)}
        />
      )}

      {/* 원격 음성 재생 (화면에 보이지 않음) */}
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
    </div>
  );
}

function CenterNote({
  children,
  spinner = false,
  retry = false,
}: {
  children: React.ReactNode;
  spinner?: boolean;
  retry?: boolean;
}) {
  return (
    <main className="min-h-dvh flex flex-col items-center justify-center gap-4 bg-cream p-6 text-center">
      {spinner && <div className="spinner" aria-hidden />}
      <p className="text-brand-deep/70 text-sm">{children}</p>
      {retry && (
        <button onClick={() => location.reload()} className="btn btn-ghost btn-sm">
          다시 시도
        </button>
      )}
    </main>
  );
}

/* ──────────────── 진입점: 역할/닉네임 결정 ──────────────── */
export default function RoomSession({ code, role }: { code: string; role: Role }) {
  const [guestNick, setGuestNick] = useState<string | null>(null);

  if (role === "guest" && guestNick === null) {
    return <NicknameGate code={code} onDone={setGuestNick} />;
  }

  return <RoomInner code={code} role={role} nickname={role === "host" ? "호스트" : guestNick ?? ""} />;
}
