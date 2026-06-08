"use client";

import { useMemo, useState } from "react";
import type { Role } from "@/lib/room/types";
import type { SpreadCount } from "@/types";
import { DECK, DECK_SIZE } from "@/lib/tarot/deck";
import { shuffledOrder } from "@/lib/tarot/shuffle";
import { getPositions, MAX_ADDITIONAL } from "@/lib/tarot/celtic";
import { downloadTxt } from "@/lib/record/summary";
import { useRoom } from "@/hooks/useRoom";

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
    <main className="min-h-screen flex items-center justify-center bg-cream p-4">
      <form onSubmit={join} className="w-full max-w-sm flex flex-col gap-3">
        <div className="text-center mb-2">
          <h1 className="font-display text-2xl font-bold text-brand-deep">규은 타로</h1>
          <p className="text-xs text-brand-deep/50 mt-1">함께 보는 타로 리딩 · 입장</p>
        </div>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="닉네임을 입력하세요"
          className="px-3 py-2 rounded-md border border-brand-deep/30 bg-white/80 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
        />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="px-4 py-2 rounded-md text-sm font-semibold bg-brand-deep text-cream hover:brightness-110 disabled:opacity-50"
        >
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
          <p className="text-sm text-brand-deep/70 py-8 text-center">기록 저장 중…</p>
        ) : (
          <>
            <textarea
              readOnly
              value={text ?? ""}
              className="flex-1 min-h-48 mb-4 px-3 py-2 rounded-md border border-brand-deep/20 bg-white/60 text-xs font-mono thin-scroll resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={onClose}
                className="px-4 py-2 rounded-md text-sm font-medium bg-cream border border-brand-deep/30 text-brand-deep hover:bg-brand-soft/40"
              >
                닫기
              </button>
              {url && (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-md text-sm font-medium bg-brand text-cream hover:brightness-95"
                >
                  서버 링크
                </a>
              )}
              <button
                onClick={() => text && downloadTxt(filename || "reading.txt", text)}
                className="px-4 py-2 rounded-md text-sm font-semibold bg-brand-deep text-cream hover:brightness-110"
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

  const order = useMemo(
    () => (state ? shuffledOrder(DECK_SIZE, state.seed) : []),
    [state?.seed], // eslint-disable-line react-hooks/exhaustive-deps
  );

  if (loading) {
    return <CenterNote>방을 불러오는 중…</CenterNote>;
  }
  if (error || !state) {
    return <CenterNote>{error ?? "방을 찾을 수 없습니다."}</CenterNote>;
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

  const canPick =
    isGuest &&
    started &&
    !completed &&
    (additionalMode
      ? state.additional.length < MAX_ADDITIONAL
      : state.selected.length < state.spreadCount);
  const canAddClarifier =
    isGuest && started && !completed && mainComplete && state.additional.length < MAX_ADDITIONAL;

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

  return (
    <div className="h-screen flex flex-col bg-cream">
      {/* 헤더 */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-brand-soft/60 bg-cream/90 backdrop-blur">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="font-display text-lg font-bold text-brand-deep leading-none">
            규은 타로
            <span className="ml-2 text-[10px] font-normal text-brand-deep/50">
              {isHost ? "호스트" : "내담자"} · {partnerOnline ? "상대 접속중" : "상대 대기중"}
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
              <button
                onClick={() => reset()}
                className="px-3 py-1.5 rounded-md text-sm font-medium bg-cream text-brand-deep border border-brand-deep/30 hover:bg-brand-soft/40"
              >
                리셋
              </button>
            </div>
          )}

          <span className="text-xs text-brand-deep/70 tabular-nums">
            {state.selected.length}/{state.spreadCount}
            {state.additional.length > 0 ? ` (+${state.additional.length})` : ""}
          </span>

          {isGuest && (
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

        <aside className="w-full md:w-80 lg:w-96 h-64 md:h-auto shrink-0">
          <ChatPanel
            messages={messages.map((m) => ({ sender: m.nickname, body: m.body }))}
            onSend={(b) => sendChat(b)}
          />
        </aside>
      </div>

      {record !== null && (
        <RecordModal
          text={record.text}
          url={record.url}
          filename={record.filename}
          saving={saving}
          onClose={() => setRecord(null)}
        />
      )}
    </div>
  );
}

function CenterNote({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-cream p-6">
      <p className="text-brand-deep/70 text-sm">{children}</p>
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
