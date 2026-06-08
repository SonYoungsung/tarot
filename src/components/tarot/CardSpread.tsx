"use client";

import Card from "./Card";

interface CardSpreadProps {
  /** 셔플된 덱 인덱스 배열 (길이 78). slot → DECK[order[slot]] */
  order: number[];
  /** 이미 뽑힌 slot 집합 */
  usedSlots: Set<number>;
  /** 카드 선택 가능 여부 (시작 전/완료 후엔 false) */
  canPick: boolean;
  onPick: (slot: number) => void;
}

export default function CardSpread({
  order,
  usedSlots,
  canPick,
  onPick,
}: CardSpreadProps) {
  const n = order.length;
  const center = (n - 1) / 2;

  return (
    <div
      className={`w-full overflow-x-auto thin-scroll pt-10 pb-4 transition-opacity ${
        canPick ? "" : "opacity-50"
      }`}
    >
      <div className="flex items-end justify-center min-w-max px-10">
        {order.map((_, slot) => {
          const used = usedSlots.has(slot);
          const angle = (slot - center) * 0.22; // 살짝 부채꼴
          return (
            <div
              key={slot}
              style={{
                // 겹침을 카드폭(60px)의 절반 미만으로 유지해 각 카드 중앙이 노출되게 한다
                // (절반 이상 겹치면 옆 카드가 중앙을 덮어 클릭이 막힘)
                marginLeft: slot === 0 ? 0 : -24,
                zIndex: slot,
                transform: `rotate(${angle}deg)`,
                transformOrigin: "bottom center",
              }}
              // hover/포커스 시 globals의 .spread-card가 z-index를 올려 겹침 클릭 차단을 막는다
              className="spread-card"
            >
              <Card
                faceUp={false}
                onClick={() => onPick(slot)}
                disabled={used || !canPick}
                className={`w-[74px] ${
                  used ? "opacity-20 pointer-events-none" : ""
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
