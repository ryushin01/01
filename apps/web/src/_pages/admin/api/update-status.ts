"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { orderStatusSchema } from "@/entities/order";
import { currentUser } from "@/shared/auth/index.server";
import { getDb, schema } from "@/shared/db";

const inputSchema = z.object({ orderId: z.string().min(1).max(64), status: orderStatusSchema });

export async function updateOrderStatus(input: unknown): Promise<{ ok: boolean }> {
  const user = await currentUser();
  if (user?.role !== "admin") return { ok: false };
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return { ok: false };
  const db = await getDb();
  await db
    .update(schema.orders)
    .set({ status: parsed.data.status })
    .where(eq(schema.orders.id, parsed.data.orderId));
  revalidatePath("/admin");
  return { ok: true };
}
