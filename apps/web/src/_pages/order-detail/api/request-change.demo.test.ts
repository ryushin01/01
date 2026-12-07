/**
 * 공개 데모의 주문 취소·교환 반품 신청 테스트: 로그인·주인·상태 규칙을 지키는지
 */
import { beforeEach, expect, test } from "bun:test";
import { demoActions, readDemoDb } from "@/shared/demo";
import { requestOrderChange } from "./request-change.demo";

beforeEach(() => {
  window.localStorage.clear();
  demoActions.reset();
});

// 데모 손님의 주문 둘. 시드 주문은 모두 배송 완료라, 첫째를 "결제 완료"로 바꿔 "보내기 전 주문"으로 쓴다.
function customerOrders() {
  const [first, second] = readDemoDb().orders.filter((row) => row.userId === "demo-customer");
  if (!first || !second) throw new Error("데모 손님 주문이 둘 이상 있어야 한다");
  demoActions.setOrderStatus(first.id, "paid");
  return { before: first, delivered: second };
}

test("로그인하지 않았거나 남의 주문이면 바꾸지 않는다", async () => {
  const { before } = customerOrders();
  expect(await requestOrderChange(before.id, "cancel")).toEqual({ ok: false });
  const others = readDemoDb().orders.find((row) => row.userId !== "demo-customer");
  demoActions.signIn("demo-customer");
  expect(await requestOrderChange(others?.id, "cancel")).toEqual({ ok: false });
});

test("보내기 전 주문은 취소되고, 배송 완료 주문은 교환·반품 신청이 된다", async () => {
  demoActions.signIn("demo-customer");
  const { before, delivered } = customerOrders();
  // 상태에 맞지 않는 변경은 거절한다.
  expect(await requestOrderChange(before.id, "return")).toEqual({ ok: false });
  expect(await requestOrderChange(before.id, "cancel")).toEqual({ ok: true });
  expect(readDemoDb().orders.find((row) => row.id === before.id)?.status).toBe("cancelled");
  expect(await requestOrderChange(delivered.id, "return")).toEqual({ ok: true });
  expect(readDemoDb().orders.find((row) => row.id === delivered.id)?.status).toBe("returning");
});
