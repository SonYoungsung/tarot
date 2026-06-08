"use client";

import { useEffect, useMemo, useState } from "react";
import type { SpreadCount } from "@/types";
import { DECK, DECK_SIZE } from "@/lib/tarot/deck";
import { getPositions, MAX_ADDITIONAL } from "@/lib/tarot/celtic";
import { generateSeed, shuffledOrder } from "@/lib/tarot/shuffle";
import {
  buildSummary,
  downloadTxt,
  recordFilename,
  type SummaryCard,
} from "@/lib/record/summary";

import CardSpread from "@/components/tarot/CardSpread";
import CelticCrossBoard from "@/components/tarot/CelticCrossBoard";
import SpreadControls from "@/components/tarot/SpreadControls";
import ControlBar from "@/components/session/ControlBar";
import CompleteDialog from "@/components/session/CompleteDialog";
import ChatPanel, { type ChatMessage } from "@/components/chat/ChatPanel";

export default function TarotSession() {
  const [mounted, setMounted] = useState(false);
  const [seed, setSeed] = useState(0);

  const [spreadCount, setSpreadCount] = useState<SpreadCount>(6);
  const [started, setStarted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [completedAt, setCompletedAt] = useState<number | null>(null);

  const [mainPicks, setMainPicks] = useState<number[]>([]);
  const [additionalPicks, setAdditionalPicks] = useState<number[]>([]);
  const [additionalMode, setAdditionalMode] = useState(false);

  const [nickname, setNickname] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  // 셔플 seed는 클라이언트 마운트 후 생성 (hydration mismatch 방지) — 의도된 클라이언트 전용 초기화
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setSeed(generateSeed());
    setMounted(true);
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const order = useMemo(() => shuffledOrder(DECK_SIZE, seed), [seed]);
  const positions = getPositions(spreadCount);

  const usedSlots = useMemo(
    () => new Set<number>([...mainPicks, ...additionalPicks]),
    [mainPicks, additionalPicks],
  );

  const mainCards = positions.map((_, i) =>
    i < mainPicks.length ? DECK[order[mainPicks[i]]] : null,
  );
  const additionalCards = additionalPicks.map((s) => DECK[order[s]]);

  const mainComplete = mainPicks.length === spreadCount;
  const canAddClarifier =
    started && !completed && mainComplete && additionalPicks.length < MAX_ADDITIONAL;
  const canPick =
    started &&
    !completed &&
    (additionalMode
      ? additionalPicks.length < MAX_ADDITIONAL
      : mainPicks.length < spreadCount);

  // ---- 핸들러 ----
  function handleSetCount(c: SpreadCount) {
    setSpreadCount(c);
    setMainPicks([]);
    setAdditionalPicks([]);
    setAdditionalMode(false);
  }

  function handleStart() {
    if (started) return;
    setStarted(true);
    setStartedAt(Date.now());
  }

  function handleComplete() {
    if (!started || completed) return;
    setCompleted(true);
    setCompletedAt(Date.now());
    setDialogOpen(true);
  }

  function handleReset() {
    setSeed(generateSeed());
    setSpreadCount((c) => c); // 유지
    setMainPicks([]);
    setAdditionalPicks([]);
    setAdditionalMode(false);
    setStarted(false);
    setCompleted(false);
    setStartedAt(null);
    setCompletedAt(null);
    setNickname("");
    setMessages([]);
    setDialogOpen(false);
  }

  function handlePick(slot: number) {
    if (!canPick || usedSlots.has(slot)) return;
    if (additionalMode) {
      setAdditionalPicks((a) => [...a, slot]);
      setAdditionalMode(false);
    } else {
      setMainPicks((m) => [...m, slot]);
    }
  }

  function handleAddClarifier() {
    if (!canAddClarifier) return;
    setAdditionalMode((m) => !m);
  }

  function handleSend(body: string) {
    setMessages((m) => [...m, { sender: nickname || "내담자", body }]);
  }

  function buildSummaryText(nick: string): string {
    const main: SummaryCard[] = mainPicks.map((slot, i) => {
      const c = DECK[order[slot]];
      return { label: positions[i].label, name: c.name, nameKo: c.nameKo };
    });
    const add: SummaryCard[] = additionalPicks.map((slot) => {
      const c = DECK[order[slot]];
      return { label: "추가", name: c.name, nameKo: c.nameKo };
    });
    const durationSec = startedAt
      ? Math.max(0, Math.floor(((completedAt ?? Date.now()) - startedAt) / 1000))
      : 0;
    return buildSummary({
      nickname: nick,
      spreadCount,
      additionalCount: additionalPicks.length,
      durationSec,
      startedAt,
      mainCards: main,
      additionalCards: add,
      chatLog: messages,
    });
  }

  function handleDownload(nick: string) {
    setNickname(nick);
    downloadTxt(recordFilename(nick, startedAt), buildSummaryText(nick));
    setDialogOpen(false);
  }

  // ---- 상태 안내 문구 ----
  let status = "";
  if (!started) status = "‘시작’을 누르면 타이머가 시작됩니다.";
  else if (completed) status = "리딩이 완료되었습니다.";
  else if (additionalMode) status = "추가 카드를 1장 선택하세요.";
  else if (!mainComplete)
    status = `카드를 ${spreadCount - mainPicks.length}장 더 선택하세요.`;
  else status = "메인 카드 완료 — ‘추가 카드’로 클래리파이어를 더 뽑을 수 있어요.";

  return (
    <div className="h-screen flex flex-col bg-cream">
      {/* 헤더 */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-brand-soft/60 bg-cream/90 backdrop-blur">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="font-display text-lg font-bold text-brand-deep leading-none">
            규은 타로
            <span className="ml-2 text-xs font-normal text-brand-deep/50">
              GYUEUN TOROT
            </span>
          </div>
          <SpreadControls
            spreadCount={spreadCount}
            mainSelectedCount={mainPicks.length}
            additionalCount={additionalPicks.length}
            additionalMode={additionalMode}
            canAddClarifier={canAddClarifier}
            onSetCount={handleSetCount}
            onAddClarifier={handleAddClarifier}
            onReset={handleReset}
          />
        </div>
        <ControlBar
          started={started}
          completed={completed}
          startedAt={startedAt}
          completedAt={completedAt}
          onStart={handleStart}
          onComplete={handleComplete}
        />
      </header>

      {/* 본문 */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0">
        {/* 좌: 스프레드 영역 */}
        <section className="relative flex-1 min-w-0 flex flex-col overflow-hidden">
          {/* 로고 워터마크 */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-center bg-no-repeat opacity-[0.08]"
            style={{
              backgroundImage: "url(/brand/logo.png)",
              backgroundSize: "min(55%, 460px)",
            }}
          />

          <div className="relative flex-1 overflow-y-auto thin-scroll px-4 pt-3 pb-6 flex flex-col">
            <p className="text-center text-sm text-brand-deep/70 mb-3">{status}</p>
            <div className="flex-1 flex items-start justify-center">
              {mounted ? (
                <CelticCrossBoard
                  spreadCount={spreadCount}
                  cards={mainCards}
                  additional={additionalCards}
                />
              ) : (
                <p className="text-brand-deep/50 mt-10">셔플 중…</p>
              )}
            </div>
          </div>

          {/* 하단 78장 스프레드 */}
          <div className="relative border-t border-brand-soft/60 bg-cream/70">
            {mounted && (
              <CardSpread
                order={order}
                usedSlots={usedSlots}
                canPick={canPick}
                onPick={handlePick}
              />
            )}
          </div>
        </section>

        {/* 우: 채팅 */}
        <aside className="w-full md:w-80 lg:w-96 h-64 md:h-auto shrink-0">
          <ChatPanel messages={messages} onSend={handleSend} />
        </aside>
      </div>

      <CompleteDialog
        open={dialogOpen}
        initialNickname={nickname}
        getPreview={buildSummaryText}
        onDownload={handleDownload}
        onClose={() => setDialogOpen(false)}
      />
    </div>
  );
}
