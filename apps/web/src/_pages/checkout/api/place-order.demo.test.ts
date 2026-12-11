/**
 * 정적 데모의 주문 만들기 테스트: 로그인 확인, 입력 검사, 금액 재계산, 승인 뒤에만 저장.
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { findProduct, salePrice } from "@01/catalog";
import { pointsBalance } from "@/entities/order";
import { demoActions, readDemoDb } from "@/shared/demo";
import { DECLINE_CARD } from "../model/payment";
import { placeOrder } from "./place-order.demo";

// 올바른 주문서 값. 테스트마다 일부만 바꿔 쓴다(`{ ...form, cardNumber: … }`).
const form = {
  recipient: "데모 손님",
  phone: "010-1234-5678",
  postcode: "04524",
  address: "서울특별시 중구 세종대로 110",
  method: "card" as const,
  cardNumber: "4242 4242 4242 4242",
  cardExpiry: "12/30",
  cardCvc: "123",
  agree: true,
};
const lines = [{ slug: "plain-band-4mm", quantity: 2 }];

// 테스트마다 데모 DB를 처음 상태로
beforeEach(() => {
  window.localStorage.clear();
  demoActions.reset();
});

describe("정적 데모 주문(place-order.demo)", () => {
  test("로그인하지 않았으면 주문하지 않는다", async () => {
    expect(await placeOrder({ form, lines })).toEqual({ ok: false, error: "auth" });
  });

  test("잘못된 입력·거절 카드는 주문을 남기지 않는다", async () => {
    demoActions.signIn("demo-customer");
    expect(await placeOrder({ form: { ...form, phone: "1" }, lines })).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(await placeOrder({ form: { ...form, cardNumber: DECLINE_CARD }, lines })).toEqual({
      ok: false,
      error: "declined",
    });
    expect(readDemoDb().orders).toHaveLength(72);
  });

  test("목록에 없는 상품뿐이면 빈 장바구니로 본다", async () => {
    demoActions.signIn("demo-customer");
    expect(await placeOrder({ form, lines: [{ slug: "no-such", quantity: 1 }] })).toEqual({
      ok: false,
      error: "empty",
    });
  });

  test("재고보다 많이 담으면 결제하지 않고 주문도 남기지 않는다", async () => {
    demoActions.signIn("demo-customer");
    // orbit-01-black의 재고는 12개. 한 줄은 9개까지라 두 줄로 나눠 18개를 보낸다(화면을 거치지 않은 요청).
    const tooMany = [
      { slug: "orbit-01-black", quantity: 9 },
      { slug: "orbit-01-black", quantity: 9 },
    ];
    expect(await placeOrder({ form, lines: tooMany })).toEqual({ ok: false, error: "stock" });
    expect(readDemoDb().orders).toHaveLength(72);
  });

  test("쿠폰: 쓸 수 없으면 거절하고, 쓰면 결제 금액에서 빼서 남긴다", async () => {
    demoActions.signIn("demo-customer");
    expect(await placeOrder({ form, lines, coupon: "NOPE" })).toEqual({
      ok: false,
      error: "coupon",
    });
    expect(readDemoDb().orders).toHaveLength(72);
    const plain = await placeOrder({ form, lines });
    const withCoupon = await placeOrder({ form, lines, coupon: "zero01" });
    expect(plain.ok && withCoupon.ok).toBe(true);
    const [second, first] = readDemoDb().orders;
    expect(second?.total).toBe((first?.total ?? 0) - 10_000);
    expect(second?.discount).toBe((first?.discount ?? 0) + 10_000);
    expect(second?.payment?.amount).toBe(second?.total);
  });

  test("쿠폰: 쓴 쿠폰을 주문에 남기고, 같은 손님이 다시 쓰면 거절한다(취소한 주문의 쿠폰은 다시 쓸 수 있다)", async () => {
    demoActions.signIn("demo-customer");
    const first = await placeOrder({ form, lines, coupon: "zero01" });
    expect(first.ok).toBe(true);
    expect(readDemoDb().orders[0]).toMatchObject({ couponCode: "ZERO01", couponDiscount: 10_000 });
    expect(await placeOrder({ form, lines, coupon: "ZERO01" })).toEqual({
      ok: false,
      error: "couponUsed",
    });
    // 다른 쿠폰은 쓸 수 있다(이 장바구니는 WELCOME10 최소 금액 미달이라 쿠폰 없이 확인).
    expect((await placeOrder({ form, lines })).ok).toBe(true);
    if (first.ok) demoActions.setOrderStatus(first.orderId, "cancelled");
    expect((await placeOrder({ form, lines, coupon: "ZERO01" })).ok).toBe(true);
  });

  test("적립금: 잔액 안에서 쓰면 결제 금액에서 빼고, 잔액보다 많거나 최소 결제 금액 아래로는 거절하며, 결제 금액의 1%를 적립한다", async () => {
    demoActions.signIn("demo-customer");
    const balance = pointsBalance(readDemoDb().orders, "demo-customer");
    expect(balance).toBeGreaterThan(0);
    expect(await placeOrder({ form, lines, points: balance + 1 })).toEqual({
      ok: false,
      error: "points",
    });
    const plain = await placeOrder({ form, lines });
    const used = await placeOrder({ form, lines, points: 100 });
    expect(plain.ok && used.ok).toBe(true);
    const [second, first] = readDemoDb().orders;
    expect(second?.total).toBe((first?.total ?? 0) - 100);
    expect(second?.pointsUsed).toBe(100);
    expect(second?.pointsEarned).toBe(Math.floor((second?.total ?? 0) / 100));
    expect(second?.payment?.amount).toBe(second?.total);
    // 취소하면 쓴 적립금이 돌아오고 그 주문의 적립은 없어진다.
    const after = pointsBalance(readDemoDb().orders, "demo-customer");
    if (used.ok) demoActions.setOrderStatus(used.orderId, "cancelled");
    expect(pointsBalance(readDemoDb().orders, "demo-customer")).toBe(
      after + 100 - (second?.pointsEarned ?? 0),
    );
  });

  test("승인되면 상품 목록 값으로 금액을 다시 계산해 이 손님의 주문으로 남긴다", async () => {
    demoActions.signIn("demo-customer");
    const result = await placeOrder({ form, lines });
    expect(result.ok).toBe(true);
    const order = readDemoDb().orders[0];
    const product = findProduct("plain-band-4mm");
    expect(order?.id).toBe(result.ok ? result.orderId : "");
    expect(order).toMatchObject({ userId: "demo-customer", status: "paid" });
    expect(order?.items[0]?.salePrice).toBe(product ? salePrice(product) : -1);
    expect(order?.payment).toMatchObject({ method: "card", cardLast4: "4242" });
  });

  test("재고: 주문하면 담은 수량만큼 줄고, 남은 재고보다 많이 주문하면 거절하며, 취소하면 되돌아온다", async () => {
    demoActions.signIn("demo-customer");
    // 재고를 3으로 정해 두고 2개씩 주문한다(lines는 2개).
    demoActions.setStock("plain-band-4mm", 3);
    const stockNow = () => readDemoDb().stock["plain-band-4mm"];
    const first = await placeOrder({ form, lines });
    expect(first.ok).toBe(true);
    expect(stockNow()).toBe(1);
    // 남은 1개보다 많이 담으면 결제 전에 거절한다.
    expect(await placeOrder({ form, lines })).toEqual({ ok: false, error: "stock" });
    if (first.ok) demoActions.setOrderStatus(first.orderId, "cancelled");
    expect(stockNow()).toBe(3);
    // 취소를 되돌리면(관리자) 다시 줄어든다.
    if (first.ok) demoActions.setOrderStatus(first.orderId, "paid");
    expect(stockNow()).toBe(1);
  });
});
