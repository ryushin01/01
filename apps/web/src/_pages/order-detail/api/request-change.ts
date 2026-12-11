"use server";

/**
 * 손님의 주문 취소·교환 반품 신청(서버 모드). 공개 데모는 같은 이름의 request-change.demo.ts를 쓴다.
 * 순서: 로그인 확인 → 입력 확인 → "내 주문인지" 확인 → 지금 상태에서 할 수 있는 변경인지 확인 → 상태 바꾸기.
 * 화면은 할 수 없는 버튼을 숨기지만, 요청은 화면을 거치지 않고도 올 수 있으므로 여기서 다시 확인한다.
 */
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { canCancelKeepingPoints } from "@/entities/order";
import { getOrderOf } from "@/entities/order/index.server";
import { changeStock } from "@/entities/product/index.server";
import { currentUser } from "@/shared/auth/index.server";
import { getDb, schema } from "@/shared/db";
import { allowedChange, CHANGED_STATUS, type ChangeResult, parseChange } from "../model/change";

export async function requestOrderChange(orderId: unknown, change: unknown): Promise<ChangeResult> {
  const user = await currentUser();
  if (!user) return { ok: false };
  const action = parseChange(change);
  if (typeof orderId !== "string" || orderId.length > 64 || !action) return { ok: false };
  // 관리자라도 여기서는 자기 주문만 바꾼다(남의 주문은 관리 화면에서).
  const order = await getOrderOf(user.id, orderId);
  if (!order || allowedChange(order.status) !== action) return { ok: false };
  const db = await getDb();
  // 적립금 확인과 상태 변경을 한 트랜잭션으로 묶어, 그 사이 들어온 주문이 같은 적립금을 쓰지 못하게 한다.
  const result = await db.transaction(async (tx): Promise<ChangeResult> => {
    if (action === "cancel") {
      const mine = await tx.select().from(schema.orders).where(eq(schema.orders.userId, user.id));
      // 이 주문의 적립금을 이미 다른 주문에 썼다면 취소하면 잔액이 음수가 되므로 막는다.
      if (!canCancelKeepingPoints(mine, user.id, orderId)) return { ok: false, reason: "points" };
    }
    // 상태 조건을 함께 걸어, 그 사이 관리자가 상태를 바꿨다면 아무것도 바꾸지 않는다.
    const changed = await tx
      .update(schema.orders)
      .set({ status: CHANGED_STATUS[action] })
      .where(and(eq(schema.orders.id, orderId), eq(schema.orders.status, order.status)))
      .returning({ id: schema.orders.id });
    // 실제로 취소된 경우에만 재고를 되돌린다(같은 취소가 두 번 와도 한 번만).
    if (action === "cancel" && changed.length > 0) await changeStock(tx, order.items, 1);
    return { ok: true };
  });
  if (!result.ok) return result;
  // 이 주문을 보여 주는 화면들이 새 상태로 다시 그려지게 한다.
  revalidatePath(`/orders/${orderId}`);
  revalidatePath("/orders");
  revalidatePath("/admin");
  if (action === "cancel") {
    for (const item of order.items) revalidatePath(`/shop/products/${item.productSlug}`);
  }
  return { ok: true };
}
