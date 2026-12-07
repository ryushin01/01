/**
 * 관리 대시보드 집계 테스트(순수 함수): 일별 매출, 요약 숫자, 카테고리별 매출.
 */
import { expect, test } from "bun:test";
import { couponUsage, dailyRevenue, kpis, revenueByCategory } from "./stats";

// 기준 시각과 손으로 만든 주문 몇 건(취소 주문, 범위 밖 날짜 포함)
const now = new Date("2026-11-22T03:00:00Z");
const orders = [
  {
    id: "a",
    userId: "u1",
    total: 100000,
    status: "paid",
    createdAt: new Date("2026-11-22T01:00:00Z"),
  },
  {
    id: "b",
    userId: "u2",
    total: 50000,
    status: "delivered",
    createdAt: new Date("2026-11-21T01:00:00Z"),
  },
  {
    id: "c",
    userId: "u1",
    total: 70000,
    status: "cancelled",
    createdAt: new Date("2026-11-21T02:00:00Z"),
  },
  {
    id: "d",
    userId: "u3",
    total: 30000,
    status: "paid",
    createdAt: new Date("2026-10-01T01:00:00Z"),
  },
];

test("일별 매출: 취소는 빼고 범위 밖 날짜도 뺀다", () => {
  const result = dailyRevenue(orders, now, 3);
  expect(result).toEqual([
    { date: "2026-11-20", amount: 0 },
    { date: "2026-11-21", amount: 50000 },
    { date: "2026-11-22", amount: 100000 },
  ]);
});

test("KPI", () => {
  expect(kpis(orders)).toEqual({ revenue: 180000, orders: 3, average: 60000, customers: 3 });
  expect(kpis([]).average).toBe(0);
});

test("카테고리별 매출은 큰 순서", () => {
  const result = revenueByCategory([
    { category: "ties", salePrice: 10000, quantity: 2, orderStatus: "paid" },
    { category: "rings", salePrice: 50000, quantity: 1, orderStatus: "paid" },
    { category: "rings", salePrice: 50000, quantity: 1, orderStatus: "cancelled" },
  ]);
  expect(result).toEqual([
    { category: "rings", amount: 50000 },
    { category: "ties", amount: 20000 },
  ]);
});

test("쿠폰별 사용 횟수·할인 합계: 취소한 주문과 쿠폰 없는 주문은 뺀다", () => {
  expect(
    couponUsage([
      { status: "paid", couponCode: "ZERO01", couponDiscount: 10_000 },
      { status: "delivered", couponCode: "ZERO01", couponDiscount: 10_000 },
      { status: "paid", couponCode: "WELCOME10", couponDiscount: 50_000 },
      { status: "cancelled", couponCode: "ZERO01", couponDiscount: 10_000 },
      { status: "paid", couponCode: null },
      { status: "paid" },
    ]),
  ).toEqual([
    { code: "WELCOME10", count: 1, discount: 50_000 },
    { code: "ZERO01", count: 2, discount: 20_000 },
  ]);
});
