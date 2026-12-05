import { z } from "zod";
import { orderStatusSchema } from "@/entities/order";
import { demoActions, demoSessionUser } from "@/shared/demo";

const inputSchema = z.object({ orderId: z.string().min(1).max(64), status: orderStatusSchema });

/** 정적 데모용 주문 상태 바꾸기(빌드가 update-status.ts 대신 고른다). 데모 관리자만 바꿀 수 있다. */
export async function updateOrderStatus(input: unknown): Promise<{ ok: boolean }> {
  if (demoSessionUser()?.role !== "admin") return { ok: false };
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  return { ok: demoActions.setOrderStatus(parsed.data.orderId, parsed.data.status) };
}
