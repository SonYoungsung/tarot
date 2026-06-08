import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import type { Role, RoomChatMessage, RoomState } from "@/lib/room/types";

export interface PresenceInfo {
  role: Role;
  nickname: string;
}

export interface RoomChannelHandlers {
  onState?: (s: RoomState) => void;
  onChat?: (m: RoomChatMessage) => void;
  onPresence?: (members: PresenceInfo[]) => void;
}

/**
 * 방 채널 구독. Postgres Changes 대신 Broadcast 사용 — Guest(무인증) RLS 우회 목적.
 * 액션 수행 클라이언트가 새 상태를 broadcast하면 상대가 수신한다.
 */
export function subscribeRoom(
  supabase: SupabaseClient,
  code: string,
  me: PresenceInfo,
  handlers: RoomChannelHandlers,
): RealtimeChannel {
  const channel = supabase.channel(`room:${code}`, {
    config: { broadcast: { self: false }, presence: { key: me.role } },
  });

  channel
    .on("broadcast", { event: "state" }, ({ payload }) =>
      handlers.onState?.(payload as RoomState),
    )
    .on("broadcast", { event: "chat" }, ({ payload }) =>
      handlers.onChat?.(payload as RoomChatMessage),
    )
    .on("presence", { event: "sync" }, () => {
      const presence = channel.presenceState<PresenceInfo>();
      const members = Object.values(presence)
        .flat()
        .map((p) => ({ role: p.role, nickname: p.nickname }));
      handlers.onPresence?.(members);
    })
    .subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track(me);
      }
    });

  return channel;
}

export function broadcastState(channel: RealtimeChannel, state: RoomState) {
  return channel.send({ type: "broadcast", event: "state", payload: state });
}

export function broadcastChat(channel: RealtimeChannel, msg: RoomChatMessage) {
  return channel.send({ type: "broadcast", event: "chat", payload: msg });
}
