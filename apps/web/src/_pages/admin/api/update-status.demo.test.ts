/**
 * 정적 데모의 "주문 상태 바꾸기" 테스트. 서버 액션의 데모 구현(update-status.demo.ts)이 권한과 입력을 지키는지 본다.
 * 테스트 도구는 Bun에 들어 있는 bun:test다. `test("이름", 함수)`로 테스트 하나를 적고 `expect(값).toBe(기대)`로 확인한다.
 */
import { beforeEach, expect, test } from "bun:test";
import { demoActions, readDemoDb } from "@/shared/demo";
import { updateOrderStatus } from "./update-status.demo";

// 테스트마다 저장소를 비워 서로 영향을 주지 않게 한다(앞 테스트가 남긴 로그인·주문이 다음 테스트에 섞이지 않게).
beforeEach(() => {
  window.localStorage.clear();
  demoActions.reset();
});

// 주문 번호로 지금 상태를 읽는 도우미
const statusOf = (id: string) => readDemoDb().orders.find((order) => order.id === id)?.status;

test("데모 관리자만 주문 상태를 바꾼다", async () => {
  const before = statusOf("ord-0010");
  expect(await updateOrderStatus({ orderId: "ord-0010", status: "cancelled" })).toEqual({
    ok: false,
  });
  demoActions.signIn("demo-customer");
  expect(await updateOrderStatus({ orderId: "ord-0010", status: "cancelled" })).toEqual({
    ok: false,
  });
  expect(statusOf("ord-0010")).toBe(before);

  demoActions.signIn("demo-admin");
  expect(await updateOrderStatus({ orderId: "ord-0010", status: "cancelled" })).toEqual({
    ok: true,
  });
  expect(statusOf("ord-0010")).toBe("cancelled");
});

test("모르는 상태 값·없는 주문은 거절한다", async () => {
  demoActions.signIn("demo-admin");
  expect(await updateOrderStatus({ orderId: "ord-0010", status: "lost" })).toEqual({ ok: false });
  expect(await updateOrderStatus({ orderId: "ord-none", status: "paid" })).toEqual({ ok: false });
});
