/**
 * 상담 봇 규칙 테스트: 의도 알아내기, 상품 고르기, 답 만들기.
 */
import { describe, expect, test } from "bun:test";
import {
  type BotCatalogItem,
  type BotIntent,
  detectIntent,
  pickProducts,
  replyTo,
  salePriceOf,
} from "./bot";

// 테스트용 작은 상품 목록(실제 48개 대신 필요한 것만)
const catalog: BotCatalogItem[] = [
  {
    slug: "tie-a",
    name: { ko: "타이 A", en: "Tie A" },
    category: "ties",
    occasions: ["wedding"],
    price: 89000,
    discountRate: 10,
  },
  {
    slug: "tie-b",
    name: { ko: "타이 B", en: "Tie B" },
    category: "ties",
    occasions: ["business"],
    price: 79000,
    discountRate: 30,
  },
  {
    slug: "ring-a",
    name: { ko: "반지 A", en: "Ring A" },
    category: "rings",
    occasions: ["wedding"],
    price: 159000,
    discountRate: 40,
  },
];

describe("detectIntent", () => {
  const cases: Array<[string, BotIntent]> = [
    ["배송은 얼마나 걸려요?", "shipping"],
    ["반품하고 싶어요", "returns"],
    ["How long is shipping?", "shipping"],
    ["정장 사이즈 고르는 법", "sizing"],
    ["상담원 연결해 주세요", "agent"],
    ["넥타이 보여 줘", "recommend"],
    ["안녕하세요", "greeting"],
    ["ㅁㄴㅇㄹ", "fallback"],
  ];
  // test.each: 같은 테스트를 여러 입력으로 돌린다. 이름의 %s 자리에 각 입력이 들어간다.
  test.each(cases)("%s → %s", (text, intent) => {
    expect(detectIntent(text)).toBe(intent);
  });
});

describe("pickProducts", () => {
  test("카테고리가 있으면 그 카테고리만, 상황이 맞는 상품을 먼저 고른다", () => {
    const picks = pickProducts(catalog, { category: "ties", occasion: "wedding" });
    expect(picks.map((item) => item.slug)).toEqual(["tie-a", "tie-b"]);
  });

  test("카테고리가 없으면 상황과 할인율로 고른다", () => {
    const picks = pickProducts(catalog, { category: null, occasion: "wedding" }, 1);
    expect(picks[0]?.slug).toBe("ring-a");
  });
});

describe("replyTo", () => {
  test("추천 질문에는 상품 카드를 함께 보낸다", () => {
    const reply = replyTo("결혼식 하객 넥타이 추천", "ko", catalog);
    expect(reply.intent).toBe("recommend");
    expect(reply.products[0]).toEqual({
      slug: "tie-a",
      name: "타이 A",
      price: 89000,
      salePrice: 80100,
    });
  });

  test("영어로 물으면 영어로 답한다", () => {
    const reply = replyTo("refund please", "en", catalog);
    expect(reply.text).toContain("return");
    expect(reply.products).toHaveLength(0);
  });

  test("이벤트 질문에는 할인율이 큰 순서로 보여 준다", () => {
    const reply = replyTo("이벤트 할인 보기", "ko", catalog);
    expect(reply.products.map((card) => card.slug)).toEqual(["ring-a", "tie-b", "tie-a"]);
  });
});

test("할인가는 100원 단위로 내린다", () => {
  expect(salePriceOf({ price: 99900, discountRate: 15 })).toBe(84900);
});
