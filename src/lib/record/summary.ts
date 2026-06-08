// 완료 시 TXT 요약 생성 + 다운로드 (Phase 1: 로컬). Phase 2에서 서버 저장과 공유.

export interface SummaryCard {
  /** 포지션 라벨 (메인) 또는 'A1' 등 (추가) */
  label: string;
  name: string;
  nameKo: string;
}

export interface SummaryInput {
  nickname: string;
  spreadCount: number;
  additionalCount: number;
  durationSec: number;
  startedAt: number | null; // ms epoch
  mainCards: SummaryCard[];
  additionalCards: SummaryCard[];
  chatLog: { sender: string; body: string }[];
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}분 ${pad(s)}초`;
}

export function formatDateTime(ms: number | null): string {
  if (!ms) return "-";
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

export function recordFilename(nickname: string, startedAt: number | null): string {
  const base = (nickname || "guest").trim().replace(/\s+/g, "_");
  const d = new Date(startedAt ?? Date.now());
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(
    d.getHours(),
  )}${pad(d.getMinutes())}`;
  return `${base}_${stamp}.txt`;
}

/**
 * Storage 오브젝트 키용 ASCII 안전 파일명. Supabase Storage는 비ASCII 키를 거부하므로
 * 닉네임의 비ASCII는 제거하고, 비면 방 code를 prefix로 사용한다. (다운로드 파일명은 recordFilename 사용)
 */
export function asciiRecordKey(
  nickname: string,
  code: string,
  startedAt: number | null,
): string {
  const ascii = (nickname || "")
    .replace(/[^\x20-\x7E]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^A-Za-z0-9_-]/g, "");
  const d = new Date(startedAt ?? Date.now());
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(
    d.getHours(),
  )}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
  return `${ascii || code || "guest"}_${stamp}.txt`;
}

export function buildSummary(input: SummaryInput): string {
  const L: string[] = [];
  L.push("=====================================");
  L.push("        규은 타로 (GYUEUN TOROT)");
  L.push("        리딩 기록");
  L.push("=====================================");
  L.push(`닉네임   : ${input.nickname || "(미입력)"}`);
  L.push(`일시     : ${formatDateTime(input.startedAt)}`);
  L.push(`소요시간 : ${formatDuration(input.durationSec)}`);
  const spreadLabel =
    input.additionalCount > 0
      ? `켈틱 크로스 (${input.spreadCount}장 + 추가 ${input.additionalCount}장)`
      : `켈틱 크로스 (${input.spreadCount}장)`;
  L.push(`배열     : ${spreadLabel}`);
  L.push("");

  L.push("-------- 뽑은 카드 --------");
  input.mainCards.forEach((c, i) => {
    L.push(`${i + 1}. ${c.label.padEnd(12, " ")}: ${c.nameKo} (${c.name}) (정방향)`);
  });
  if (input.additionalCards.length > 0) {
    L.push("[추가]");
    input.additionalCards.forEach((c, i) => {
      L.push(`A${i + 1}. 클래리파이어 : ${c.nameKo} (${c.name}) (정방향)`);
    });
  }
  L.push("");

  L.push("-------- 대화 메모 --------");
  if (input.chatLog.length === 0) {
    L.push("(대화 없음)");
  } else {
    input.chatLog.forEach((m) => L.push(`[${m.sender}] ${m.body}`));
  }
  L.push("");

  L.push("=====================================");
  L.push(`생성: 규은 타로 웹앱 · ${formatDateTime(Date.now())}`);
  L.push("=====================================");
  return L.join("\n");
}

/** 브라우저에서 TXT 파일 다운로드 */
export function downloadTxt(filename: string, content: string): void {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
