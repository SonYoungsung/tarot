import type { TarotCard, Suit } from "@/types";

// 메이저 아르카나 22장: [slug, 영문, 한글]
const MAJOR: [string, string, string][] = [
  ["the-fool", "The Fool", "바보"],
  ["the-magician", "The Magician", "마법사"],
  ["the-high-priestess", "The High Priestess", "여사제"],
  ["the-empress", "The Empress", "여황제"],
  ["the-emperor", "The Emperor", "황제"],
  ["the-hierophant", "The Hierophant", "교황"],
  ["the-lovers", "The Lovers", "연인"],
  ["the-chariot", "The Chariot", "전차"],
  ["strength", "Strength", "힘"],
  ["the-hermit", "The Hermit", "은둔자"],
  ["wheel-of-fortune", "Wheel of Fortune", "운명의 수레바퀴"],
  ["justice", "Justice", "정의"],
  ["the-hanged-man", "The Hanged Man", "매달린 사람"],
  ["death", "Death", "죽음"],
  ["temperance", "Temperance", "절제"],
  ["the-devil", "The Devil", "악마"],
  ["the-tower", "The Tower", "탑"],
  ["the-star", "The Star", "별"],
  ["the-moon", "The Moon", "달"],
  ["the-sun", "The Sun", "태양"],
  ["judgement", "Judgement", "심판"],
  ["the-world", "The World", "세계"],
];

const SUITS: { key: Suit; en: string; ko: string }[] = [
  { key: "wands", en: "Wands", ko: "완드" },
  { key: "cups", en: "Cups", ko: "컵" },
  { key: "swords", en: "Swords", ko: "소드" },
  { key: "pentacles", en: "Pentacles", ko: "펜타클" },
];

const PIP_EN = [
  "Ace", "Two", "Three", "Four", "Five",
  "Six", "Seven", "Eight", "Nine", "Ten",
];
// 코트 카드: 11~14
const COURT = [
  { slug: "page", en: "Page", ko: "시종", number: 11 },
  { slug: "knight", en: "Knight", ko: "기사", number: 12 },
  { slug: "queen", en: "Queen", ko: "여왕", number: 13 },
  { slug: "king", en: "King", ko: "왕", number: 14 },
];

function buildDeck(): TarotCard[] {
  const cards: TarotCard[] = [];

  // 메이저 0~21
  MAJOR.forEach(([slug, en, ko], i) => {
    const nn = String(i).padStart(2, "0");
    cards.push({
      id: `major-${nn}`,
      name: en,
      nameKo: ko,
      arcana: "major",
      number: i,
      imagePath: `/cards/major/${nn}-${slug}.png`,
    });
  });

  // 마이너 4 슈트 × 14
  SUITS.forEach((suit) => {
    // 핍 카드 1~10
    PIP_EN.forEach((word, idx) => {
      const n = idx + 1;
      const nn = String(n).padStart(2, "0");
      cards.push({
        id: `${suit.key}-${nn}`,
        name: `${word} of ${suit.en}`,
        nameKo: n === 1 ? `${suit.ko} 에이스` : `${suit.ko} ${n}`,
        arcana: "minor",
        suit: suit.key,
        number: n,
        imagePath: `/cards/minor/${suit.key}-${nn}.png`,
      });
    });
    // 코트 카드
    COURT.forEach((c) => {
      cards.push({
        id: `${suit.key}-${c.slug}`,
        name: `${c.en} of ${suit.en}`,
        nameKo: `${suit.ko} ${c.ko}`,
        arcana: "minor",
        suit: suit.key,
        number: c.number,
        imagePath: `/cards/minor/${suit.key}-${c.slug}.png`,
      });
    });
  });

  return cards;
}

/** 78장 웨이트 타로 덱 (고정 순서). 셔플은 shuffle.ts 참고. */
export const DECK: TarotCard[] = buildDeck();

export const DECK_SIZE = DECK.length; // 78
