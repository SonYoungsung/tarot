import type { SpreadCount } from "@/types";

export type RoomStatus = "waiting" | "active" | "completed";
export type Role = "host" | "guest";

/** 클라이언트가 다루는 방 상태 (camelCase) */
export interface RoomState {
  code: string;
  hostNickname: string | null;
  guestNickname: string | null;
  status: RoomStatus;
  seed: number;
  spreadCount: SpreadCount;
  /** 메인 픽 슬롯, 선택 순서 (positionIndex = 배열 index) */
  selected: number[];
  /** 추가(클래리파이어) 슬롯 */
  additional: number[];
  startedAt: string | null;
  completedAt: string | null;
}

/** Realtime broadcast 채팅 메시지 */
export interface RoomChatMessage {
  role: Role;
  nickname: string;
  body: string;
  at: string; // ISO
}

/** DB row (snake_case) */
export interface RoomRow {
  code: string;
  host_id?: string | null;
  host_nickname: string | null;
  guest_nickname: string | null;
  status: string;
  seed: number | string | null;
  spread_count: number;
  selected: unknown;
  additional: unknown;
  started_at: string | null;
  completed_at: string | null;
}

export function rowToRoomState(r: RoomRow): RoomState {
  return {
    code: r.code,
    hostNickname: r.host_nickname,
    guestNickname: r.guest_nickname,
    status: (["waiting", "active", "completed"].includes(r.status)
      ? r.status
      : "waiting") as RoomStatus,
    seed: Number(r.seed ?? 0),
    spreadCount: r.spread_count === 10 ? 10 : 6,
    selected: Array.isArray(r.selected) ? (r.selected as number[]) : [],
    additional: Array.isArray(r.additional) ? (r.additional as number[]) : [],
    startedAt: r.started_at,
    completedAt: r.completed_at,
  };
}
