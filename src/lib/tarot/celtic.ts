import type { CelticPosition, SpreadCount } from "@/types";

// 켈틱 크로스 좌표 (역방향 없음).
// 6장 = 십자(0~5), 10장 = 십자 + 스태프(6~9).
// 2번(장애)은 1번 위에 90° 교차 배치 → 같은 셀(col2,row2)에 rotated.
//
//   3장 모드 그리드(3col×3row)          10장 모드 그리드(4col×4row)
//          [3]                                  [3]        [10]
//       [5][1/2][6]                          [5][1/2][6]   [9]
//          [4]                                  [4]        [8]
//                                                          [7]

export const POSITIONS_10: CelticPosition[] = [
  { index: 0, id: "present", label: "현재", col: 2, row: 2 },
  { index: 1, id: "challenge", label: "장애 / 도전", col: 2, row: 2, rotated: true },
  { index: 2, id: "above", label: "목표 (의식)", col: 2, row: 1 },
  { index: 3, id: "below", label: "기반 (무의식)", col: 2, row: 3 },
  { index: 4, id: "past", label: "과거", col: 1, row: 2 },
  { index: 5, id: "future", label: "미래", col: 3, row: 2 },
  { index: 6, id: "self", label: "자신", col: 4, row: 4 },
  { index: 7, id: "environment", label: "주변 환경", col: 4, row: 3 },
  { index: 8, id: "hopes-fears", label: "희망과 두려움", col: 4, row: 2 },
  { index: 9, id: "outcome", label: "결과", col: 4, row: 1 },
];

export const POSITIONS_6: CelticPosition[] = POSITIONS_10.slice(0, 6);

export function getPositions(count: SpreadCount): CelticPosition[] {
  return count === 10 ? POSITIONS_10 : POSITIONS_6;
}

/** 보드 grid 템플릿 (열/행 개수) */
export function boardGrid(count: SpreadCount): { cols: number; rows: number } {
  return count === 10 ? { cols: 4, rows: 4 } : { cols: 3, rows: 3 };
}

export const MAX_ADDITIONAL = 5;
export const MIN_ADDITIONAL = 1;
