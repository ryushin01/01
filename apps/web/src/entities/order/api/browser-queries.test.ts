/**
 * 브라우저 데모 DB 주문 조회 테스트. 서버 조회(queries.ts)와 같은 모양·같은 권한 규칙인지 본다.
 */
import { describe, expect, test } from "bun:test";
import { buildDemoSeed } from "@/shared/demo";
import { demoAdminData, demoOrderOf, demoOrdersOf } from "./browser-queries";

// 날짜를 고정해 시드가 늘 같게 한다(테스트는 "오늘"에 따라 결과가 달라지면 안 된다).
const now = new Date("2026-12-06T03:00:00Z");
const db = buildDemoSeed(now);

describe("브라우저 주문 조회(서버 queries.ts와 같은 모양)", () => {
  test("손님 주문 목록은 자기 주문만 최신순, 수량 합을 함께", () => {
    const orders = demoOrdersOf(db, "demo-customer");
    expect(orders).toHaveLength(3);
    const times = orders.map((order) => order.createdAt.getTime());
    expect([...times].sort((a, b) => b - a)).toEqual(times);
    const first = db.orders.find((order) => order.id === orders[0]?.id);
    expect(orders[0]?.itemCount).toBe(first?.items.reduce((sum, item) => sum + item.quantity, 0));
  });

  test("다른 사람 주문 상세는 관리자만 본다", () => {
    const other = db.orders.find((order) => order.userId !== "demo-customer");
    expect(other).toBeDefined();
    const id = other?.id ?? "";
    expect(demoOrderOf(db, "demo-customer", id)).toBeNull();
    expect(demoOrderOf(db, "demo-admin", id, true)?.id).toBe(id);
    expect(demoOrderOf(db, "demo-admin", "ord-none", true)).toBeNull();
  });

  test("주문 상세는 상태·결제 수단을 아는 값으로 고친다", () => {
    const mine = demoOrdersOf(db, "demo-customer")[0];
    const detail = demoOrderOf(db, "demo-customer", mine?.id ?? "");
    expect(detail?.createdAt).toBeInstanceOf(Date);
    expect(["card", "transfer", "easy"]).toContain(detail?.payment?.method ?? "");
  });

  test("관리 데이터: 최근 30일 주문과 고객 이름, 그 주문들의 품목", () => {
    const old = structuredClone(db);
    const first = old.orders[0];
    if (first) first.createdAt = new Date(now.getTime() - 40 * 86400000).toISOString();
    const data = demoAdminData(old, now);
    expect(data.orders.some((order) => order.id === first?.id)).toBe(false);
    expect(data.orders.length).toBe(71);
    expect(data.orders[0]?.customer).not.toBe("-");
    expect(data.items.every((item) => data.orders.some((order) => order.id === item.orderId))).toBe(
      true,
    );
    expect(data.allItems.length).toBeGreaterThan(data.items.length);
  });
});
