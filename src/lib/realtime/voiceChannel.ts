import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import type { Role } from "@/lib/room/types";

/**
 * WebRTC 음성통화 시그널링.
 * 방 상태/채팅(room:{code})과 분리된 별도 broadcast 채널(voice:{code})을 쓴다.
 * self:false 라 자기 신호는 되돌아오지 않는다 → 상대에게만 전달.
 */
export type VoiceSignal =
  | { kind: "offer"; from: Role; sdp: RTCSessionDescriptionInit }
  | { kind: "answer"; from: Role; sdp: RTCSessionDescriptionInit }
  | { kind: "ice"; from: Role; candidate: RTCIceCandidateInit }
  | { kind: "hangup"; from: Role };

export function subscribeVoice(
  supabase: SupabaseClient,
  code: string,
  onSignal: (s: VoiceSignal) => void,
): RealtimeChannel {
  const channel = supabase.channel(`voice:${code}`, {
    config: { broadcast: { self: false } },
  });
  channel
    .on("broadcast", { event: "signal" }, ({ payload }) =>
      onSignal(payload as VoiceSignal),
    )
    .subscribe();
  return channel;
}

export function sendVoiceSignal(channel: RealtimeChannel, signal: VoiceSignal) {
  return channel.send({ type: "broadcast", event: "signal", payload: signal });
}
