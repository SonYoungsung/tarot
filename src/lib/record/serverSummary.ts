import { DECK, DECK_SIZE } from "@/lib/tarot/deck";
import { shuffledOrder } from "@/lib/tarot/shuffle";
import { getPositions } from "@/lib/tarot/celtic";
import { buildSummary, type SummaryCard } from "@/lib/record/summary";
import { rowToRoomState, type RoomRow } from "@/lib/room/types";

interface DbMessage {
  sender_nickname: string | null;
  body: string;
}

/** 서버에서 방 상태 + 메시지로 TXT 요약 생성 (슬롯 → 카드 해석은 seed 기반) */
export function buildRoomSummary(row: RoomRow, messages: DbMessage[]) {
  const state = rowToRoomState(row);
  const order = shuffledOrder(DECK_SIZE, state.seed);
  const positions = getPositions(state.spreadCount);

  const mainCards: SummaryCard[] = state.selected.map((slot, i) => {
    const c = DECK[order[slot]];
    return { label: positions[i]?.label ?? `${i + 1}`, name: c.name, nameKo: c.nameKo };
  });
  const additionalCards: SummaryCard[] = state.additional.map((slot) => {
    const c = DECK[order[slot]];
    return { label: "추가", name: c.name, nameKo: c.nameKo };
  });

  const startedAt = state.startedAt ? Date.parse(state.startedAt) : null;
  const endedAt = state.completedAt ? Date.parse(state.completedAt) : Date.now();
  const durationSec = startedAt
    ? Math.max(0, Math.floor((endedAt - startedAt) / 1000))
    : 0;

  const text = buildSummary({
    nickname: state.guestNickname ?? "",
    spreadCount: state.spreadCount,
    additionalCount: state.additional.length,
    durationSec,
    startedAt,
    mainCards,
    additionalCards,
    chatLog: messages.map((m) => ({ sender: m.sender_nickname ?? "", body: m.body })),
  });

  return { text, durationSec, startedAt };
}
