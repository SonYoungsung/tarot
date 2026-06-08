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
    <div className="w-full overflow-x-auto thin-scroll pt-10 pb-4">
      <div className="flex items-end justify-center min-w-max px-10">
        {order.map((_, slot) => {
          const used = usedSlots.has(slot);
          const angle = (slot - center) * 0.22; // 살짝 부채꼴
          return (
            <div
              key={slot}
              style={{
                marginLeft: slot === 0 ? 0 : -36,
                zIndex: slot,
                transform: `rotate(${angle}deg)`,
                transformOrigin: "bottom center",
              }}
              className="transition-opacity"
            >
              <Card
                faceUp={false}
                onClick={() => onPick(slot)}
                disabled={used || !canPick}
                className={`w-[60px] ${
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
