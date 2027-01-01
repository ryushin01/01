"use server";

/**
 * 관리자의 상품 이름·정가 고치기(서버 모드). 공개 데모는 같은 이름의 update-product.demo.ts를 쓴다.
 * 순서: 관리자 확인 → 입력 확인 → 있는 상품인지 확인 → 저장(있으면 바꾸고 없으면 넣기).
 */
import { revalidatePath } from "next/cache";
import { findProduct } from "@/entities/product";
import { currentUser } from "@/shared/auth/index.server";
import { getDb, schema } from "@/shared/db";
import { parseProductInput } from "../model/product-input";

export async function updateProduct(
  slug: unknown,
  name: unknown,
  price: unknown,
): Promise<{ ok: boolean }> {
  const user = await currentUser();
  if (user?.role !== "admin") return { ok: false };
  const input = parseProductInput(slug, name, price);
  if (!input.ok || !findProduct(input.slug)) return { ok: false };
  const db = await getDb();
  const values = { name: input.name, price: input.price };
  await db
    .insert(schema.productOverrides)
    .values({ slug: input.slug, ...values })
    .onConflictDoUpdate({
      target: schema.productOverrides.slug,
      set: { ...values, updatedAt: new Date() },
    });
  // 이름·가격은 거의 모든 화면에 나오므로 레이아웃부터 통째로 새로 그리게 한다.
  revalidatePath("/", "layout");
  return { ok: true };
}
