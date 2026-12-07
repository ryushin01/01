/**
 * 관리자가 고친 상품 재고 읽기(서버 모드). 코드의 상품 목록 위에 덮어쓰는 값만 DB에 있다.
 * 서버 전용이라 `index.server.ts`로만 내보낸다(브라우저 번들에 DB 코드가 들어가지 않게).
 */
import { getDb, schema } from "@/shared/db";

/**
 * slug → 고친 재고. 고친 적 없는 상품은 들어 있지 않다(그 상품은 코드의 재고를 쓴다).
 */
export async function stockOverrides(): Promise<Record<string, number>> {
  const db = await getDb();
  const rows = await db.select().from(schema.productStock);
  return Object.fromEntries(rows.map((row) => [row.slug, row.stock]));
}
