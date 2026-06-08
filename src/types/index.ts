// 도메인 타입 — 타로 카드 / 세션 상태

export type Arcana = "major" | "minor";
export type Suit = "wands" | "cups" | "swords" | "pentacles";

export interface TarotCard {
  /** 고유 id: 'major-00', 'wands-01', 'wands-page' 등 */
  id: string;
  /** 영문 카드명 */
  name: string;
  /** 한글 카드명 */
  nameKo: string;
  arcana: Arcana;
  suit?: Suit;
  /** major: 0~21, minor: 1~14 (11 Page, 12 Knight, 13 Queen, 14 King) */
  number: number;
  /** public/cards 이하 경로. 이미지 없으면 컴포넌트가 텍스트 fallback */
  imagePath: string;
}

/** 켈틱 크로스 포지션 정의 */
export interface CelticPosition {
  /** 0-based 선택 순서 */
  index: number;
  id: string;
  /** 한글 라벨 (예: 현재, 장애) */
  label: string;
  /** CSS grid column (1-based) */
  col: number;
  /** CSS grid row (1-based) */
  row: number;
  /** true면 90° 교차 회전 (2번 장애 카드) — 역방향 의미 아님 */
  rotated?: boolean;
}

/** 선택된 카드 = 덱 인덱스 + 배치 슬롯 */
export interface SelectedCard {
  /** shuffledOrder 상의 위치(스프레드에서 어떤 카드를 눌렀는지) */
  deckIndex: number;
  /** 메인 배열의 포지션 index, 또는 추가카드면 -1 */
  positionIndex: number;
}

export type SpreadCount = 6 | 10;

export type SessionPhase = "idle" | "selecting" | "reading" | "completed";
