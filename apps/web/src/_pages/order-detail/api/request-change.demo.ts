/**
 * 공개 데모용 주문 취소·교환 반품 신청(빌드가 request-change.ts 대신 고른다).
 * 서버 버전과 같은 순서로 확인하고, 브라우저 데모 DB의 상태를 바꾼다(이 브라우저에서만 보인다).
 */
import { demoOrderOf } from "@/entities/order";
import { demoActions, demoSessionUser, readDemoDb } from "@/shared/demo";
import { allowedChange, CHANGED_STATUS, parseChange } from "../model/change";

export async function requestOrderChange(
  orderId: unknown,
  change: unknown,
): Promise<{ ok: boolean }> {
  const user = demoSessionUser();
  if (!user) return { ok: false };
  const action = parseChange(change);
  if (typeof orderId !== "string" || orderId.length > 64 || !action) return { ok: false };
  const order = demoOrderOf(readDemoDb(), user.id, orderId);
  if (!order || allowedChange(order.status) !== action) return { ok: false };
  return { ok: demoActions.setOrderStatus(orderId, CHANGED_STATUS[action]) };
}
