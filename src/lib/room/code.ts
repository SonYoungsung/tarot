import { randomInt } from "node:crypto";

// 혼동되는 글자(0,o,1,l 등) 제외
const ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";

/** 공유 링크용 짧은 방 코드 */
export function generateCode(len = 6): string {
  let s = "";
  for (let i = 0; i < len; i++) s += ALPHABET[randomInt(0, ALPHABET.length)];
  return s;
}

/** 셔플 시드 (uint32) */
export function generateSeed(): number {
  return randomInt(0, 0xffffffff);
}
