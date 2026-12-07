/**
 * 쿠폰 계산 테스트: 비율·정액 할인, 최대 할인, 최소 금액, 코드 다듬기, 주문 금액 반영.
 */
import { expect, test } from "bun:test";
import { applyCoupon, normalizeCouponCode, orderAmounts } from "./coupon";

test("코드는 앞뒤 빈칸을 떼고 대문자로 본다", () => {
  expect(normalizeCouponCode("  welcome10 ")).toBe("WELCOME10");
});

test("WELCOME10: 10만 원 이상 10%, 100원 아래 버림, 최대 5만 원", () => {
  expect(applyCoupon("WELCOME10", 123_456)).toEqual({
    ok: true,
    code: "WELCOME10",
    discount: 12_300,
  });
  expect(applyCoupon("welcome10", 900_000)).toEqual({
    ok: true,
    code: "WELCOME10",
    discount: 50_000,
  });
  expect(applyCoupon("WELCOME10", 99_900)).toEqual({ ok: false, reason: "minimum" });
});

test("ZERO01: 5만 원 이상 1만 원, 없는 코드는 거절", () => {
  expect(applyCoupon("ZERO01", 50_000)).toEqual({ ok: true, code: "ZERO01", discount: 10_000 });
  expect(applyCoupon("NOPE", 500_000)).toEqual({ ok: false, reason: "unknown" });
});

test("주문 금액: 쿠폰 할인은 할인·결제 금액에 들어가고 배송비는 그대로", () => {
  // orbit-01-black 한 개(할인가 5만 원 이상이라 무료 배송)
  const lines = [{ slug: "orbit-01-black", quantity: 1 }];
  const plain = orderAmounts(lines);
  const coupon = orderAmounts(lines, "ZERO01");
  if (!plain.ok || !coupon.ok) throw new Error("금액 계산 실패");
  expect(plain.amounts.coupon).toBeNull();
  expect(coupon.amounts.coupon).toEqual({ code: "ZERO01", discount: 10_000 });
  expect(coupon.amounts.total).toBe(plain.amounts.total - 10_000);
  expect(coupon.amounts.discount).toBe(plain.amounts.discount + 10_000);
  expect(coupon.amounts.shippingFee).toBe(plain.amounts.shippingFee);
});

test("빈 장바구니는 쿠폰을 따지지 않는다(빈 장바구니로 거절되게)", () => {
  const result = orderAmounts([], "WELCOME10");
  expect(result.ok && result.amounts.count).toBe(0);
});
