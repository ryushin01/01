/**
 * 정적 데모용 주문 상태 바꾸기(빌드가 update-status.ts 대신 고른다).
 * 서버 대신 브라우저 데모 DB를 고친다. 서버 버전과 같은 순서(권한 → 입력 검사 → 갱신)를 지킨다.
 * 데모 관리자만 바꿀 수 있고, 바꾼 상태는 이 브라우저에서만 보인다.
 */
import * as z from "zod/mini";
import { orderStatusSchema } from "@/entities/order";
import { demoActions, demoSessionUser } from "@/shared/demo";

const inputSchema = z.object({
  orderId: z.string().check(z.minLength(1), z.maxLength(64)),
  status: orderStatusSchema,
});

export async function updateOrderStatus(input: unknown): Promise<{ ok: boolean }> {
  if (demoSessionUser()?.role !== "admin") return { ok: false };
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  return { ok: demoActions.setOrderStatus(parsed.data.orderId, parsed.data.status) };
}
