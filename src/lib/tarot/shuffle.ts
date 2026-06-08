// 결정적(seeded) 셔플 — 동일 seed면 양쪽 클라이언트가 같은 스프레드를 재현한다.

/** mulberry32 PRNG: seed(uint32) → 0~1 난수 생성기 */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * seed로 0..size-1 인덱스 배열을 Fisher–Yates 셔플.
 * 결과 = 뒤집힌 스프레드의 표시 순서(각 슬롯이 어떤 덱 카드인지).
 */
export function shuffledOrder(size: number, seed: number): number[] {
  const rng = mulberry32(seed);
  const arr = Array.from({ length: size }, (_, i) => i);
  for (let i = size - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** 새 셔플 seed 생성 (브라우저). 리셋 시 호출. */
export function generateSeed(): number {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    return crypto.getRandomValues(new Uint32Array(1))[0];
  }
  return Math.floor(Math.random() * 0xffffffff);
}
