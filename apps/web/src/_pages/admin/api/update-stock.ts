"use server";

/**
 * 관리자의 상품 재고 고치기(서버 모드). 공개 데모는 같은 이름의 update-stock.demo.ts를 쓴다.
 * 순서: 관리자 확인 → 입력 확인(있는 상품, 0~9999 정수) → 저장(있으면 바꾸고 없으면 넣기).
 */
import { revalidatePath } from "next/cache";
import { findProduct } from "@/entities/product";
import { currentUser } from "@/shared/auth/index.server";
import { getDb, schema } from "@/shared/db";
import { parseStockInput } from "../model/stock-input";

export async function updateStock(slug: unknown, stock: unknown): Promise<{ ok: boolean }> {
  const user = await currentUser();
  if (user?.role !== "admin") return { ok: false };
  const input = parseStockInput(slug, stock);
  if (!input || !findProduct(input.slug)) return { ok: false };
  const db = await getDb();
  // onConflictDoUpdate: 같은 slug 줄이 이미 있으면 새 줄을 넣는 대신 그 줄의 값을 바꾼다(upsert).
  await db
    .insert(schema.productStock)
    .values({ slug: input.slug, stock: input.stock })
    .onConflictDoUpdate({
      target: schema.productStock.slug,
      set: { stock: input.stock, updatedAt: new Date() },
    });
  // 재고를 보여 주는 화면을 새 값으로 다시 그리게 한다.
  revalidatePath("/admin/products");
  revalidatePath(`/shop/products/${input.slug}`);
  return { ok: true };
}
