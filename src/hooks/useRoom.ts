"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createBrowserSupabase } from "@/lib/supabase/client";
import {
  broadcastChat,
  broadcastState,
  subscribeRoom,
  type PresenceInfo,
} from "@/lib/realtime/roomChannel";
import type { Role, RoomChatMessage, RoomState } from "@/lib/room/types";
import type { SpreadCount } from "@/types";

type Method = "POST" | "PATCH";

export function useRoom(code: string, role: Role, nickname: string) {
  const [state, setState] = useState<RoomState | null>(null);
  const [messages, setMessages] = useState<RoomChatMessage[]>([]);
  const [partners, setPartners] = useState<PresenceInfo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const channelRef = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    let cancelled = false;
    const supabase = createBrowserSupabase();

    (async () => {
      try {
        const res = await fetch(`/api/rooms/${code}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "방을 찾을 수 없습니다");
        if (!cancelled) setState(data.room as RoomState);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "오류");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    const channel = subscribeRoom(
      supabase,
      code,
      { role, nickname },
      {
        onState: (s) => setState(s),
        onChat: (m) => setMessages((prev) => [...prev, m]),
        onPresence: (members) => setPartners(members),
      },
    );
    channelRef.current = channel;

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [code, role, nickname]);

  const applyRoom = useCallback((room: RoomState) => {
    setState(room);
    const ch = channelRef.current;
    if (ch) void broadcastState(ch, room);
  }, []);

  const call = useCallback(
    async (url: string, body: unknown, method: Method) => {
      const res = await fetch(url, {
        method,
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "요청 실패");
      if (data.room) applyRoom(data.room as RoomState);
      return data;
    },
    [applyRoom],
  );

  // 호스트 액션
  const start = useCallback(
    () => call(`/api/rooms/${code}`, { action: "start" }, "PATCH"),
    [call, code],
  );
  const complete = useCallback(
    () => call(`/api/rooms/${code}`, { action: "complete" }, "PATCH"),
    [call, code],
  );
  const reset = useCallback(
    () => call(`/api/rooms/${code}`, { action: "reset" }, "PATCH"),
    [call, code],
  );
  const setCount = useCallback(
    (c: SpreadCount) =>
      call(`/api/rooms/${code}`, { action: "setCount", spreadCount: c }, "PATCH"),
    [call, code],
  );

  // 게스트 액션 — pick은 직렬화(이전 요청 커밋 후 다음 전송)해 서버 read-modify-write race 방지.
  // 빠르게 연속 클릭해도 선택이 누락되지 않는다.
  const pickChain = useRef<Promise<unknown>>(Promise.resolve());
  const pick = useCallback(
    (slot: number, mode: "main" | "additional") => {
      const next = pickChain.current
        .catch(() => {})
        .then(() =>
          call(`/api/rooms/${code}/guest`, { action: "pick", slot, mode }, "POST"),
        );
      pickChain.current = next;
      return next;
    },
    [call, code],
  );

  // 채팅 (양쪽): 낙관적 로컬 + broadcast + 영속
  const sendChat = useCallback(
    async (body: string) => {
      const msg: RoomChatMessage = {
        role,
        nickname: nickname || (role === "host" ? "호스트" : "내담자"),
        body,
        at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, msg]);
      const ch = channelRef.current;
      if (ch) void broadcastChat(ch, msg);
      try {
        await fetch(`/api/rooms/${code}/messages`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(msg),
        });
      } catch {
        // 영속 실패해도 실시간 표시는 유지
      }
    },
    [code, role, nickname],
  );

  return {
    state,
    messages,
    partners,
    error,
    loading,
    start,
    complete,
    reset,
    setCount,
    pick,
    sendChat,
  };
}
