"use client";

import { useEffect, useState } from "react";
import type { CelticPosition, SpreadCount, TarotCard } from "@/types";
import { boardGrid, getPositions } from "@/lib/tarot/celtic";
import Card from "./Card";

interface CelticCrossBoardProps {
  spreadCount: SpreadCount;
  /** positions와 같은 길이. 아직 안 뽑힌 포지션은 null */
  cards: (TarotCard | null)[];
  additional: TarotCard[];
}

/** 마운트 시 뒤집힘→앞면으로 플립되며 공개.
 *  회전(90°)은 rise 애니메이션의 transform과 충돌하므로 바깥 래퍼에서 처리한다. */
function BoardCard({ card }: { card: TarotCard }) {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setUp(true), 60);
    return () => clearTimeout(t);
  }, []);
  return <Card card={card} faceUp={up} rise className="w-full" />;
}

function PositionCell({
  position,
  card,
}: {
  position: CelticPosition;
  card: TarotCard | null;
}) {
  // 3번(목표)·4번(기반)을 1·2번 카드 쌍의 한가운데로 옮겨 1·2가 한 그룹으로 보이게 한다
  const centerOverPair = position.id === "above" || position.id === "below";
  return (
    <div
      style={{
        gridColumn: position.col,
        gridRow: position.row,
        width: "var(--cell)",
        transform: centerOverPair
          ? "translateX(calc((var(--cell) + 0.5rem) / 2))"
          : undefined,
      }}
      className="relative justify-self-center self-center"
    >
      <span className="absolute -top-2 -left-2 z-20 w-5 h-5 rounded-full bg-brand-deep text-cream text-[11px] font-semibold flex items-center justify-center shadow">
        {position.index + 1}
      </span>
      {card ? (
        <BoardCard card={card} />
      ) : (
        <div className="aspect-[2/3.4] w-full rounded-lg border-2 border-dashed border-brand-soft/70 bg-cream/40 flex items-center justify-center">
          <span className="text-[10px] text-brand-deep/50 text-center px-1 font-display">
            {position.label}
          </span>
        </div>
      )}
    </div>
  );
}

export default function CelticCrossBoard({
  spreadCount,
  cards,
  additional,
}: CelticCrossBoardProps) {
  const positions = getPositions(spreadCount);
  const { cols } = boardGrid(spreadCount);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex flex-row items-start justify-center gap-3">
        <div
          className="grid"
          style={{
            gridTemplateColumns: `repeat(${cols}, var(--cell))`,
            gridAutoRows: "calc(var(--cell) * 1.7)",
            gap: "0.5rem",
            // @ts-expect-error CSS custom property
            "--cell": "clamp(62px, 10.5vw, 112px)",
          }}
        >
          {positions.map((p) => (
            <PositionCell key={p.id} position={p} card={cards[p.index] ?? null} />
          ))}
        </div>

        {/* 추가 카드(클래리파이어): 보드 오른쪽 여백에 세로로 쌓인다 */}
        {additional.length > 0 && (
          <div className="flex flex-col gap-2 pt-1 shrink-0">
            <div className="text-[11px] text-brand-deep/60 font-display whitespace-nowrap">
              추가 카드
            </div>
            {additional.map((c, i) => (
              <div
                key={`${c.id}-${i}`}
                style={{ width: "clamp(56px, 8.5vw, 92px)" }}
                className="relative"
              >
                <span className="absolute -top-2 -left-2 z-20 w-5 h-5 rounded-full bg-brand text-cream text-[10px] font-semibold flex items-center justify-center shadow">
                  A{i + 1}
                </span>
                <BoardCard card={c} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 포지션 범례 */}
      <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-[11px] text-brand-deep/70 max-w-xl">
        {positions.map((p) => (
          <span key={p.id}>
            <b className="text-brand-deep">{p.index + 1}</b> {p.label}
          </span>
        ))}
      </div>
    </div>
  );
}
