"use server";

/**
 * 주문 상태를 바꾸는 Server Action(서버 모드). 정적 데모 빌드는 update-status.demo.ts를 고른다.
 * Server Action은 화면의 버튼에서만 불리는 것처럼 보여도, 실제로는 누구나 직접 요청을 보낼 수 있는 공개 엔드포인트다.
 * 그래서 화면에서 버튼을 숨겼더라도 여기서 "관리자인지"와 "입력이 올바른지"를 반드시 다시 확인한다.
 */
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import * as z from "zod/mini";
import { orderStatusSchema } from "@/entities/order";
import { changeStock } from "@/entities/product/index.server";
import { currentUser } from "@/shared/auth/index.server";
import { getDb, schema } from "@/shared/db";

// 입력 모양: 주문 번호(1~64자)와 허용된 상태 값
const inputSchema = z.object({
  orderId: z.string().check(z.minLength(1), z.maxLength(64)),
  status: orderStatusSchema,
});

export async function updateOrderStatus(input: unknown): Promise<{ ok: boolean }> {
  // 1) 권한: 관리자가 아니면 거절
  const user = await currentUser();
  if (user?.role !== "admin") return { ok: false };
  // 2) 입력 검사: input은 unknown이라 검사를 통과하기 전에는 쓸 수 없다.
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  // 3) DB 갱신: UPDATE orders SET status = … WHERE id = …
  const { orderId, status } = parsed.data;
  const db = await getDb();
  const items = await db.transaction(async (tx) => {
    const [order] = await tx
      .select({ status: schema.orders.status })
      .from(schema.orders)
      .where(eq(schema.orders.id, orderId));
    if (!order) return [];
    await tx.update(schema.orders).set({ status }).where(eq(schema.orders.id, orderId));
    // 취소로 넘어가면 재고를 되돌리고, 취소에서 다른 상태로 되돌리면 다시 줄인다(공개 데모와 같은 규칙).
    const wasCancelled = order.status === "cancelled";
    const isCancelled = status === "cancelled";
    if (wasCancelled === isCancelled) return [];
    const rows = await tx
      .select()
      .from(schema.orderItems)
      .where(eq(schema.orderItems.orderId, orderId));
    await changeStock(tx, rows, isCancelled ? 1 : -1);
    return rows;
  });
  // 4) /admin의 서버 렌더 결과(캐시)를 버려 다음에 열 때 새 상태가 보이게 한다.
  revalidatePath("/admin");
  for (const item of items) revalidatePath(`/shop/products/${item.productSlug}`);
  return { ok: true };
}
