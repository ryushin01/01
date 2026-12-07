/**
 * 적립금 규칙 테스트(순수 함수): 적립 금액, 쓸 수 있는 최대 금액, 잔액(취소한 주문 제외).
 */
import { expect, test } from "bun:test";
import { earnedPoints, MIN_PAYMENT, maxUsablePoints, pointsBalance } from "./points";

test("결제 금액의 1%를 적립하고 1원 아래는 버린다", () => {
  expect(earnedPoints(221_200)).toBe(2212);
  expect(earnedPoints(99)).toBe(0);
});

test("쓸 수 있는 적립금은 잔액과 (결제 금액 - 최소 결제 금액) 중 작은 값이다", () => {
  expect(maxUsablePoints(5000, 100_000)).toBe(5000);
  expect(maxUsablePoints(5000, 3000)).toBe(3000 - MIN_PAYMENT);
  expect(maxUsablePoints(5000, 500)).toBe(0);
});

test("잔액은 취소하지 않은 내 주문의 적립 - 사용 합이다", () => {
  const orders = [
    { userId: "a", status: "paid", pointsEarned: 1000, pointsUsed: 0 },
    { userId: "a", status: "delivered", pointsEarned: 500, pointsUsed: 700 },
    { userId: "a", status: "cancelled", pointsEarned: 900, pointsUsed: 400 },
    { userId: "b", status: "paid", pointsEarned: 300 },
    { userId: "a", status: "paid" },
  ];
  expect(pointsBalance(orders, "a")).toBe(800);
  expect(pointsBalance(orders, "b")).toBe(300);
});
