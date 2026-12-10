/**
 * 적립금 규칙 테스트(순수 함수): 적립 금액, 쓸 수 있는 최대 금액, 잔액(취소한 주문 제외).
 */
import { expect, test } from "bun:test";
import {
  canCancelKeepingPoints,
  earnedPoints,
  MIN_PAYMENT,
  maxUsablePoints,
  pointsBalance,
} from "./points";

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

// 취소하면 그 주문의 적립이 사라진다. 그 적립을 이미 다른 주문에 썼다면 잔액이 음수가 되므로 취소를 막는다.
test("이미 다른 주문에 쓴 적립금을 낳은 주문은 취소할 수 없다", () => {
  const orders = [
    { id: "o1", userId: "a", status: "delivered", pointsEarned: 2000, pointsUsed: 0 },
    { id: "o2", userId: "a", status: "paid", pointsEarned: 30, pointsUsed: 1500 },
  ];
  // o1을 취소하면 잔액이 30 - 1500 = -1470이 된다.
  expect(canCancelKeepingPoints(orders, "a", "o1")).toBe(false);
  // o2(적립금을 쓴 주문)를 취소하면 쓴 1500이 돌아와 잔액이 2000이 된다.
  expect(canCancelKeepingPoints(orders, "a", "o2")).toBe(true);
  // 적립금을 쓰지 않았다면 어느 주문이든 취소할 수 있다.
  expect(
    canCancelKeepingPoints(
      [{ id: "o3", userId: "a", status: "paid", pointsEarned: 500 }],
      "a",
      "o3",
    ),
  ).toBe(true);
});
