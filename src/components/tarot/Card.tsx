"use client";

import { useState } from "react";
import type { TarotCard } from "@/types";

interface CardProps {
  card?: TarotCard | null;
  /** true면 앞면, false면 뒷면(뒤집힌 상태) */
  faceUp?: boolean;
  /** 켈틱 2번(장애) 카드: 90° 교차 회전. 역방향 의미 아님 */
  rotated?: boolean;
  onClick?: () => void;
  className?: string;
  /** 진입 시 떠오르는 애니메이션 */
  rise?: boolean;
  disabled?: boolean;
}

function FrontFallback({ card }: { card?: TarotCard | null }) {
  if (!card) {
    return <div className="w-full h-full bg-cream" />;
  }
  return (
    <div className="w-full h-full bg-cream border border-brand-soft flex flex-col items-center justify-center gap-1 px-1 text-center select-none">
      <span className="text-[10px] leading-none text-brand-deep/60">
        {card.arcana === "major" ? `${card.number}` : ""}
      </span>
      <span className="font-display text-brand-deep text-[clamp(0.6rem,1.4vw,0.9rem)] font-semibold leading-tight">
        {card.nameKo}
      </span>
      <span className="text-brand-deep/55 text-[clamp(0.45rem,1vw,0.65rem)] leading-tight">
        {card.name}
      </span>
      <span className="mt-0.5 text-brand text-xs">❦</span>
    </div>
  );
}

function CardBack() {
  return (
    <div className="w-full h-full bg-brand-deep flex items-center justify-center border border-brand">
      <div className="w-2/3 h-2/3 border-2 border-brand-soft/70 rotate-45 flex items-center justify-center">
        <div className="w-1/2 h-1/2 border border-brand-soft/50 rotate-45" />
      </div>
    </div>
  );
}

export default function Card({
  card,
  faceUp = false,
  rotated = false,
  onClick,
  className = "",
  rise = false,
  disabled = false,
}: CardProps) {
  const [imgError, setImgError] = useState(false);
  const interactive = !!onClick && !disabled;

  return (
    <div
      className={`card-3d aspect-[2/3.4] ${rise ? "animate-rise" : ""} ${
        interactive ? "cursor-pointer hover:-translate-y-1 transition-transform" : ""
      } ${className}`}
      style={rotated ? { transform: "rotate(90deg)" } : undefined}
      onClick={interactive ? onClick : undefined}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick?.();
              }
            }
          : undefined
      }
    >
      <div className={`card-inner ${faceUp ? "" : "is-down"} shadow-md rounded-lg`}>
        <div className="card-face">
          {card && !imgError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={card.imagePath}
              alt={card.name}
              onError={() => setImgError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <FrontFallback card={card} />
          )}
        </div>
        <div className="card-face card-face--back">
          <CardBack />
        </div>
      </div>
    </div>
  );
}
