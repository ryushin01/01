/**
 * 쿠폰: 목록과 할인 계산. 화면(미리 보기)·서버 액션·데모 액션이 같은 함수로 계산해 금액이 늘 같다.
 * 쿠폰 할인은 상품 할인가 합계(배송비 제외)에 걸고, 배송비(5만 원 이상 무료)는 쿠폰 전 금액으로 정한다.
 */
import { PRODUCTS, type Product } from "@01/catalog";
import { type CartLine, type CartTotals, cartTotals } from "@/entities/cart";

export interface Coupon {
  code: string;
  // "rate"는 percent% 할인(최대 max원), "amount"는 amount원 할인
  kind: "rate" | "amount";
  value: number;
  max?: number;
  // 상품 할인가 합계가 이 금액 이상일 때만 쓸 수 있다.
  minimum: number;
}

// 가상 쇼핑몰의 쿠폰. 결제 화면의 안내 문구(checkout.coupon.hint)와 맞춘다.
export const COUPONS: readonly Coupon[] = [
  { code: "WELCOME10", kind: "rate", value: 10, max: 50000, minimum: 100000 },
  { code: "ZERO01", kind: "amount", value: 10000, minimum: 50000 },
];

/**
 * 입력한 코드를 다듬는다(앞뒤 빈칸 제거, 대문자). "welcome10 " → "WELCOME10"
 */
export function normalizeCouponCode(code: string): string {
  return code.trim().toUpperCase();
}

// 쿠폰 확인 결과: 성공이면 할인 금액, 실패면 사유(없는 쿠폰 · 최소 금액 미달)
export type CouponResult =
  { ok: true; code: string; discount: number } | { ok: false; reason: "unknown" | "minimum" };

/**
 * 상품 할인가 합계(goods)에 쿠폰을 건다. 비율 할인은 100원 아래를 버리고, 할인이 합계보다 크지 않게 한다.
 */
export function applyCoupon(code: string, goods: number): CouponResult {
  const coupon = COUPONS.find((item) => item.code === normalizeCouponCode(code));
  if (!coupon) return { ok: false, reason: "unknown" };
  if (goods < coupon.minimum) return { ok: false, reason: "minimum" };
  const raw =
    coupon.kind === "rate" ? Math.floor((goods * coupon.value) / 100 / 100) * 100 : coupon.value;
  const discount = Math.min(raw, coupon.max ?? raw, goods);
  return { ok: true, code: coupon.code, discount };
}

// 주문 금액: 장바구니 금액 + 쿠폰. discount·total은 쿠폰까지 반영한 값이다(주문 기록의 discount 칸에 그대로 넣는다).
export interface OrderAmounts extends CartTotals {
  coupon: { code: string; discount: number } | null;
}

/**
 * 장바구니 줄과 쿠폰 코드(없으면 빈 글자)로 주문 금액을 계산한다.
 * 쿠폰을 쓸 수 없으면 사유와 함께 쿠폰 없는 금액을 돌려준다(화면은 그 금액을 보여 주고, 서버는 주문을 거절한다).
 */
export function orderAmounts(
  lines: readonly CartLine[],
  couponCode = "",
  catalog: readonly Product[] = PRODUCTS,
):
  | { ok: true; amounts: OrderAmounts }
  | { ok: false; reason: "unknown" | "minimum"; amounts: OrderAmounts } {
  const totals = cartTotals(lines, catalog);
  // 쿠폰이 없거나 장바구니가 비었으면 쿠폰을 따지지 않는다(빈 장바구니는 부르는 쪽이 따로 거절한다).
  if (!couponCode.trim() || totals.count === 0) {
    return { ok: true, amounts: { ...totals, coupon: null } };
  }
  // 상품 할인가 합계 = 결제 금액 - 배송비
  const result = applyCoupon(couponCode, totals.total - totals.shippingFee);
  if (!result.ok) return { ...result, amounts: { ...totals, coupon: null } };
  return {
    ok: true,
    amounts: {
      ...totals,
      discount: totals.discount + result.discount,
      total: totals.total - result.discount,
      coupon: { code: result.code, discount: result.discount },
    },
  };
}

/**
 * 이 손님이 이 쿠폰을 이미 썼는지 본다. 쿠폰은 손님마다 한 번만 쓸 수 있고, 취소한 주문에 쓴 쿠폰은 다시 쓸 수 있다.
 * 데모 액션이 브라우저 데모 DB의 주문으로 부른다(서버 액션은 같은 조건을 SQL로 묻는다).
 */
export function couponUsedBy(
  orders: ReadonlyArray<{ userId: string; status: string; couponCode?: string | null }>,
  userId: string,
  code: string,
): boolean {
  return orders.some(
    (order) => order.userId === userId && order.couponCode === code && order.status !== "cancelled",
  );
}
