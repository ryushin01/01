/**
 * 주문서 검사 규칙(zod 스키마)과 시험 결제의 테스트. 화면 없이 순수 함수만 부른다.
 */
import { describe, expect, test } from "bun:test";
import { DECLINE_CARD, mockGateway } from "./payment";
import { checkoutFormSchema, isFutureExpiry } from "./schema";

// 통과하는 기준 값
const valid = {
  recipient: "김하늘",
  phone: "010-1234-5678",
  postcode: "04524",
  address: "서울특별시 중구 세종대로 110",
  method: "card" as const,
  cardNumber: "4242 4242 4242 4242",
  cardExpiry: "12/30",
  cardCvc: "123",
  agree: true,
};

describe("주문서 검증", () => {
  test("올바른 값은 통과", () => {
    expect(checkoutFormSchema.safeParse(valid).success).toBe(true);
  });

  test("잘못된 칸마다 화면 문구 키를 돌려준다", () => {
    const result = checkoutFormSchema.safeParse({
      ...valid,
      phone: "123",
      cardNumber: "42",
      agree: false,
    });
    expect(result.success).toBe(false);
    const messages = result.error?.issues.map((issue) => issue.message).sort();
    expect(messages).toEqual(["agree", "cardNumber", "phone"]);
  });

  test("계좌이체면 카드 칸을 보지 않는다", () => {
    expect(
      checkoutFormSchema.safeParse({ ...valid, method: "transfer", cardNumber: "" }).success,
    ).toBe(true);
  });

  test("유효기간은 이번 달부터", () => {
    const now = new Date("2026-11-22T00:00:00Z");
    expect(isFutureExpiry("11/26", now)).toBe(true);
    expect(isFutureExpiry("10/26", now)).toBe(false);
    expect(isFutureExpiry("13/30", now)).toBe(false);
  });
});

describe("시험 결제", () => {
  test("승인 카드는 끝 4자리를 남긴다", async () => {
    const result = await mockGateway.charge({
      orderId: "o1",
      amount: 1000,
      method: "card",
      cardNumber: "4242424242424242",
    });
    expect(result).toMatchObject({ status: "approved", cardLast4: "4242" });
  });

  test("거절 카드는 거절", async () => {
    const result = await mockGateway.charge({
      orderId: "o1",
      amount: 1000,
      method: "card",
      cardNumber: DECLINE_CARD,
    });
    expect(result).toMatchObject({ status: "declined", reason: "card_declined" });
  });
});
