import { beforeEach, expect, test } from "bun:test";
import { demoActions, readDemoDb } from "@/shared/demo";
import { updateOrderStatus } from "./update-status.demo";

beforeEach(() => {
  window.localStorage.clear();
  demoActions.reset();
});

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
