/**
 * 관리자가 고친 상품 재고 읽기(서버 모드). 코드의 상품 목록 위에 덮어쓰는 값만 DB에 있다.
 * 서버 전용이라 `index.server.ts`로만 내보낸다(브라우저 번들에 DB 코드가 들어가지 않게).
 */
import { findProduct } from "@01/catalog";
import { sql } from "drizzle-orm";
import { getDb, schema } from "@/shared/db";

type Db = Awaited<ReturnType<typeof getDb>>;

/**
 * slug → 고친 재고. 고친 적 없는 상품은 들어 있지 않다(그 상품은 코드의 재고를 쓴다).
 * q에 트랜잭션을 넘기면 그 트랜잭션 안에서 읽는다.
 */
export async function stockOverrides(q?: Pick<Db, "select">): Promise<Record<string, number>> {
  const rows = await (q ?? (await getDb())).select().from(schema.productStock);
  return Object.fromEntries(rows.map((row) => [row.slug, row.stock]));
}

/**
 * 품목 수량만큼 재고를 줄이거나(sign -1, 주문) 되돌린다(sign 1, 취소). 0 아래로는 내려가지 않는다.
 * 고친 적 없는 상품은 상품 목록의 재고에서 시작하고, 있으면 DB 값에서 바로 더하고 빼(읽고 쓰는 사이에 다른 주문이 끼어도 값이 맞게) 저장한다.
 * 공개 데모의 moveStock(shared/demo/store.ts)과 같은 규칙이다.
 */
export async function changeStock(
  q: Pick<Db, "insert">,
  items: ReadonlyArray<{ productSlug: string; quantity: number }>,
  sign: 1 | -1,
): Promise<void> {
  for (const item of items) {
    const product = findProduct(item.productSlug);
    // 상품 목록에서 사라진 상품은 재고를 따지지 않는다.
    if (!product) continue;
    const delta = sign * item.quantity;
    await q
      .insert(schema.productStock)
      .values({ slug: product.slug, stock: Math.max(0, product.stock + delta) })
      .onConflictDoUpdate({
        target: schema.productStock.slug,
        set: {
          stock: sql`greatest(${schema.productStock.stock} + ${delta}, 0)`,
          updatedAt: new Date(),
        },
      });
  }
}
