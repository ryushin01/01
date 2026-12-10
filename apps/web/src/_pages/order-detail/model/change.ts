/**
 * 손님이 스스로 할 수 있는 주문 변경의 규칙. 화면(버튼을 보일지)과 주문을 바꾸는 쪽(서버 액션·데모)이 같은 규칙을 쓴다.
 * - 결제 완료·상품 준비 중: 아직 보내지 않았으므로 바로 취소할 수 있다.
 * - 배송 완료: 교환·반품을 신청할 수 있다(상태가 "returning"이 되고, 관리자가 확인한다).
 * - 그 밖(배송 중·신청함·취소): 할 수 있는 것이 없다.
 */
import type { OrderStatus } from "@/entities/order";

export type OrderChange = "cancel" | "return";

// 변경 결과. reason "points": 이 주문으로 쌓인 적립금을 이미 다른 주문에 써서 취소하면 잔액이 음수가 된다.
export type ChangeResult = { ok: boolean; reason?: "points" };

export function allowedChange(status: OrderStatus): OrderChange | null {
  if (status === "paid" || status === "preparing") return "cancel";
  if (status === "delivered") return "return";
  return null;
}

// 변경을 마친 뒤의 상태
export const CHANGED_STATUS: Record<OrderChange, OrderStatus> = {
  cancel: "cancelled",
  return: "returning",
};

// 바깥에서 온 변경 요청 값을 확인한다(서버 액션은 누구나 호출할 수 있다).
export function parseChange(value: unknown): OrderChange | null {
  return value === "cancel" || value === "return" ? value : null;
}
