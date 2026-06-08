import type { CelticPosition, SpreadCount } from "@/types";

// 켈틱 크로스 좌표 (역방향 없음).
// 2번(장애)은 90° 교차 십자 대신 세로 그대로 1번 오른쪽 칸에 둔다.
// 6장 = 가운데 가로줄(과거-현재-장애-미래) + 위/아래(목표/기반), 10장 = + 스태프(6~9).
//
//   6장 모드 그리드(4col×3row)        10장 모드 그리드(5col×4row)
//        [5]                                [5]              [10]
//   [4][1][2][6]                       [4][1][2][6]   [9]
//        [3]                                [3]              [8]
//                                                            [7]

export const POSITIONS_10: CelticPosition[] = [
  { index: 0, id: "present", label: "현재", col: 2, row: 2 },
  { index: 1, id: "challenge", label: "장애 / 도전", col: 3, row: 2 },
  { index: 2, id: "below", label: "기반 (무의식)", col: 2, row: 3 },
  { index: 3, id: "past", label: "과거", col: 1, row: 2 },
  { index: 4, id: "above", label: "목표 (의식)", col: 2, row: 1 },
  { index: 5, id: "future", label: "미래", col: 4, row: 2 },
  { index: 6, id: "self", label: "자신", col: 5, row: 4 },
  { index: 7, id: "environment", label: "주변 환경", col: 5, row: 3 },
  { index: 8, id: "hopes-fears", label: "희망과 두려움", col: 5, row: 2 },
  { index: 9, id: "outcome", label: "결과", col: 5, row: 1 },
];

export const POSITIONS_6: CelticPosition[] = POSITIONS_10.slice(0, 6);

export function getPositions(count: SpreadCount): CelticPosition[] {
  return count === 10 ? POSITIONS_10 : POSITIONS_6;
}

/** 보드 grid 템플릿 (열/행 개수) */
export function boardGrid(count: SpreadCount): { cols: number; rows: number } {
  return count === 10 ? { cols: 5, rows: 4 } : { cols: 4, rows: 3 };
}

export const MAX_ADDITIONAL = 5;
export const MIN_ADDITIONAL = 1;
