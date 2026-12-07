/**
 * 데모 시드와 브라우저 데모 DB 테스트: 시드가 늘 같은지, 저장·다른 탭·깨진 저장값·초기화가 맞게 동작하는지.
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { DEMO_ACCOUNTS } from "../config/env";
import { parseDemoDb } from "./schema";
import { buildDemoSeed } from "./seed";
import {
  DEMO_DB_KEY,
  DEMO_SESSION_KEY,
  demoActions,
  demoSessionUser,
  demoState,
  readDemoDb,
} from "./store";

// 날짜를 고정해 시드를 늘 같게
const now = new Date("2026-12-06T03:00:00Z");

// 테스트마다 저장소와 데모 DB를 처음 상태로
beforeEach(() => {
  window.localStorage.clear();
  demoActions.reset();
});

describe("데모 시드", () => {
  test("같은 시각이면 늘 같은 데모 계정·주문(서버 시드와 같은 번호 ord-0001~0072)", () => {
    const first = buildDemoSeed(now);
    expect(buildDemoSeed(now)).toEqual(first);
    expect(first.users.map((user) => user.email).slice(0, 2)).toEqual([
      DEMO_ACCOUNTS.customer.email,
      DEMO_ACCOUNTS.admin.email,
    ]);
    expect(first.orders).toHaveLength(72);
    expect(first.orders[0]?.id).toBe("ord-0001");
    expect(first.orders.at(-1)?.id).toBe("ord-0072");
    expect(first.orders.filter((order) => order.userId === "demo-customer")).toHaveLength(3);
  });

  test("주문 금액은 품목 할인가 합에 배송비를 더하고 쿠폰 할인을 뺀 값이고 결제 금액과 같다", () => {
    for (const order of buildDemoSeed(now).orders) {
      const items = order.items.reduce((sum, item) => sum + item.salePrice * item.quantity, 0);
      expect(order.total).toBe(items + order.shippingFee - (order.couponDiscount ?? 0));
      expect(order.payment?.amount).toBe(order.total);
    }
  });

  test("시드는 저장 형식(zod) 검사를 통과한다", () => {
    expect(parseDemoDb(JSON.stringify(buildDemoSeed(now)))).not.toBeNull();
  });
});

describe("브라우저 데모 DB", () => {
  test("처음 읽으면 시드를 저장하고, 로그인은 비어 있다", () => {
    expect(readDemoDb().orders).toHaveLength(72);
    expect(parseDemoDb(window.localStorage.getItem(DEMO_DB_KEY))?.orders).toHaveLength(72);
    expect(demoSessionUser()).toBeNull();
  });

  test("바꾼 내용(로그인·주문 상태)은 바로 localStorage에 남는다", () => {
    demoActions.signIn("demo-admin");
    expect(window.localStorage.getItem(DEMO_SESSION_KEY)).toBe("demo-admin");
    expect(demoActions.setOrderStatus("ord-0010", "cancelled")).toBe(true);
    const saved = parseDemoDb(window.localStorage.getItem(DEMO_DB_KEY));
    expect(saved?.orders.find((order) => order.id === "ord-0010")?.status).toBe("cancelled");
    expect(demoActions.setOrderStatus("ord-none", "cancelled")).toBe(false);
  });

  test("다른 탭에서 바뀐 저장값을 다시 읽는다(storage 이벤트)", () => {
    const changed = buildDemoSeed(now);
    changed.orders = changed.orders.slice(0, 5);
    window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(changed));
    window.localStorage.setItem(DEMO_SESSION_KEY, "demo-customer");
    window.dispatchEvent(new window.StorageEvent("storage", { key: DEMO_DB_KEY }));
    expect(readDemoDb().orders).toHaveLength(5);
    expect(demoSessionUser()?.email).toBe(DEMO_ACCOUNTS.customer.email);
  });

  test("저장값이 깨졌거나 없는 사용자로 로그인돼 있으면 시드·로그아웃 상태로 시작한다", () => {
    window.localStorage.setItem(DEMO_DB_KEY, '{"version":2}');
    window.localStorage.setItem(DEMO_SESSION_KEY, "ghost");
    window.dispatchEvent(new window.StorageEvent("storage", { key: DEMO_SESSION_KEY }));
    expect(demoState.db.orders).toHaveLength(72);
    expect(demoSessionUser()).toBeNull();
  });

  test("초기화하면 가입·주문·로그인이 사라지고 시드로 돌아간다", () => {
    demoActions.addUser({
      id: "user-1",
      name: "새 손님",
      email: "new@example.com",
      role: "customer",
      passwordHash: null,
    });
    demoActions.signIn("user-1");
    demoActions.reset();
    expect(readDemoDb().users.some((user) => user.id === "user-1")).toBe(false);
    expect(demoSessionUser()).toBeNull();
    expect(window.localStorage.getItem(DEMO_SESSION_KEY)).toBeNull();
  });
});
