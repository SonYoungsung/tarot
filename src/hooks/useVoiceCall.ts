"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { createBrowserSupabase } from "@/lib/supabase/client";
import {
  sendVoiceSignal,
  subscribeVoice,
  type VoiceSignal,
} from "@/lib/realtime/voiceChannel";
import type { Role } from "@/lib/room/types";

export type CallState = "idle" | "calling" | "ringing" | "connected";

// 무료 공개 STUN. NAT 통과가 어려운 망에서는 추후 TURN 추가 필요(계획서 §12).
const ICE_SERVERS: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }];

function micError(e: unknown): string {
  if (e instanceof DOMException) {
    if (e.name === "NotAllowedError" || e.name === "SecurityError")
      return "마이크 권한이 거부되었습니다. 브라우저 설정에서 허용해 주세요.";
    if (e.name === "NotFoundError") return "사용 가능한 마이크를 찾을 수 없습니다.";
  }
  return "통화를 시작할 수 없습니다.";
}

/**
 * 1:1 음성통화 훅. 한쪽이 startCall() 하면 상대는 ringing → acceptCall()로 연결.
 * 오디오 전용(영상 없음), 재협상 없음. remoteStream을 <audio>에 연결해 재생한다.
 */
export function useVoiceCall(code: string, role: Role) {
  const [callState, setCallState] = useState<CallState>("idle");
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  const channelRef = useRef<RealtimeChannel | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);
  const incomingOfferRef = useRef<RTCSessionDescriptionInit | null>(null);

  // 시그널 채널 구독 (마운트 ~ 언마운트)
  useEffect(() => {
    const supabase = createBrowserSupabase();

    function send(signal: VoiceSignal) {
      const ch = channelRef.current;
      if (ch) void sendVoiceSignal(ch, signal);
    }

    async function drainIce(pc: RTCPeerConnection) {
      const pending = pendingIceRef.current;
      pendingIceRef.current = [];
      for (const c of pending) {
        try {
          await pc.addIceCandidate(c);
        } catch {
          // 유효하지 않은 후보는 무시
        }
      }
    }

    function teardown() {
      pcRef.current?.close();
      pcRef.current = null;
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      pendingIceRef.current = [];
      incomingOfferRef.current = null;
    }

    function endLocal() {
      teardown();
      setCallState("idle");
      setRemoteStream(null);
      setMuted(false);
    }

    async function handleSignal(signal: VoiceSignal) {
      if (signal.from === role) return; // 안전장치 (self:false라 보통 안 옴)
      switch (signal.kind) {
        case "offer":
          // 이미 통화/발신 중이면 새 발신은 무시(통화중)
          if (pcRef.current) return;
          incomingOfferRef.current = signal.sdp;
          setCallState("ringing");
          break;
        case "answer": {
          const pc = pcRef.current;
          if (pc && pc.signalingState !== "stable") {
            await pc.setRemoteDescription(signal.sdp);
            await drainIce(pc);
          }
          break;
        }
        case "ice": {
          const pc = pcRef.current;
          if (pc && pc.remoteDescription) {
            try {
              await pc.addIceCandidate(signal.candidate);
            } catch {
              // 무시
            }
          } else {
            // 원격 설명 도착 전 후보는 큐잉
            pendingIceRef.current.push(signal.candidate);
          }
          break;
        }
        case "hangup":
          endLocal();
          break;
      }
    }

    const channel = subscribeVoice(supabase, code, (s) => void handleSignal(s));
    channelRef.current = channel;

    // 핸들러를 외부 콜백에서 쓰도록 ref 노출
    sendRef.current = send;
    drainIceRef.current = drainIce;
    endLocalRef.current = endLocal;

    return () => {
      teardown();
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [code, role]);

  // useEffect 내부 함수를 액션 콜백에서 재사용하기 위한 ref 브리지
  const sendRef = useRef<(s: VoiceSignal) => void>(() => {});
  const drainIceRef = useRef<(pc: RTCPeerConnection) => Promise<void>>(
    async () => {},
  );
  const endLocalRef = useRef<() => void>(() => {});

  function newPeer(): RTCPeerConnection {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pc.onicecandidate = (e) => {
      if (e.candidate)
        sendRef.current({ kind: "ice", from: role, candidate: e.candidate.toJSON() });
    };
    pc.ontrack = (e) => setRemoteStream(e.streams[0] ?? null);
    pc.onconnectionstatechange = () => {
      const s = pc.connectionState;
      if (s === "connected") setCallState("connected");
      else if (s === "failed" || s === "disconnected" || s === "closed")
        endLocalRef.current();
    };
    return pc;
  }

  async function getMic(): Promise<MediaStream> {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: true,
      video: false,
    });
    localStreamRef.current = stream;
    return stream;
  }

  // 발신
  const startCall = useCallback(async () => {
    setError(null);
    try {
      const stream = await getMic();
      const pc = newPeer();
      pcRef.current = pc;
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      setCallState("calling");
      sendRef.current({ kind: "offer", from: role, sdp: offer });
    } catch (e) {
      setError(micError(e));
      endLocalRef.current();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  // 수신 수락
  const acceptCall = useCallback(async () => {
    const offer = incomingOfferRef.current;
    if (!offer) return;
    setError(null);
    try {
      const stream = await getMic();
      const pc = newPeer();
      pcRef.current = pc;
      stream.getTracks().forEach((t) => pc.addTrack(t, stream));
      await pc.setRemoteDescription(offer);
      await drainIceRef.current(pc);
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      incomingOfferRef.current = null;
      sendRef.current({ kind: "answer", from: role, sdp: answer });
    } catch (e) {
      setError(micError(e));
      sendRef.current({ kind: "hangup", from: role });
      endLocalRef.current();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  const declineCall = useCallback(() => {
    incomingOfferRef.current = null;
    sendRef.current({ kind: "hangup", from: role });
    endLocalRef.current();
  }, [role]);

  const hangUp = useCallback(() => {
    sendRef.current({ kind: "hangup", from: role });
    endLocalRef.current();
  }, [role]);

  const toggleMute = useCallback(() => {
    const stream = localStreamRef.current;
    if (!stream) return;
    setMuted((prev) => {
      const next = !prev;
      stream.getAudioTracks().forEach((t) => (t.enabled = !next));
      return next;
    });
  }, []);

  return {
    callState,
    muted,
    error,
    remoteStream,
    startCall,
    acceptCall,
    declineCall,
    hangUp,
    toggleMute,
  };
}
