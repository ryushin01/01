/**
 * 주문 상태와 결제 수단의 허용 값. 배열(화면의 선택 목록용) → zod 검사기 → 타입 순서로 한 곳에서 정한다.
 */
import * as z from "zod/mini";

// 결제 완료 → 상품 준비 → 배송 중 → 배송 완료, 그리고 취소
// returning: 손님이 배송 완료 뒤 교환·반품을 신청한 상태(관리자가 확인한 뒤 다른 상태로 바꾼다)
export const ORDER_STATUSES = [
  "paid",
  "preparing",
  "shipped",
  "delivered",
  "returning",
  "cancelled",
] as const;
export const orderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

// 카드, 계좌이체, 간편결제
export const PAYMENT_METHODS = ["card", "transfer", "easy"] as const;
export const paymentMethodSchema = z.enum(PAYMENT_METHODS);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

/**
 * DB의 글자를 상태 타입으로 좁힌다. 모르는 값이면 "paid"로 본다(화면이 깨지지 않게 하는 안전한 기본값).
 */
export function toStatus(value: string): OrderStatus {
  const parsed = orderStatusSchema.safeParse(value);
  return parsed.success ? parsed.data : "paid";
}

/**
 * DB의 글자를 결제 수단 타입으로 좁힌다. 모르는 값이면 "card".
 */
export function toMethod(value: string): PaymentMethod {
  const parsed = paymentMethodSchema.safeParse(value);
  return parsed.success ? parsed.data : "card";
}
