/**
 * 관리자가 고친 상품 이름·정가 읽기(서버 모드). 서버 전용이라 `index.server.ts`로만 내보낸다.
 */
import type { ProductEdits } from "@01/catalog";
import { getDb, schema } from "@/shared/db";

type Db = Awaited<ReturnType<typeof getDb>>;

/** slug → 고친 이름·정가. q에 트랜잭션을 넘기면 그 트랜잭션 안에서 읽는다. */
export async function productEdits(q?: Pick<Db, "select">): Promise<ProductEdits> {
  const rows = await (q ?? (await getDb())).select().from(schema.productOverrides);
  return Object.fromEntries(rows.map((row) => [row.slug, { name: row.name, price: row.price }]));
}
