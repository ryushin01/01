/**
 * 서버 모드 재고 바꾸기(changeStock) 테스트: 메모리 PGlite에 실제 SQL로 줄이고 되돌리고, 0 아래로 내려가지 않는지 본다.
 */
import { expect, mock, test } from "bun:test";
import { findProduct } from "@01/catalog";

// server-only는 서버 번들 밖에서 가져오면 오류를 내므로 테스트에서는 빈 모듈로 바꾼다.
mock.module("server-only", () => ({}));
// 파일 대신 메모리 DB를 쓴다(getDb가 처음 불릴 때 읽으므로 가져오기 전에 정한다).
process.env.PGLITE_DATA_DIR = "memory://stock-test";
const { changeStock, stockOverrides } = await import("./stock");
const { getDb } = await import("@/shared/db");

test("주문하면 상품 목록 재고에서 줄고, 취소하면 되돌아오며, 0 아래로는 내려가지 않는다", async () => {
  const slug = "plain-band-4mm";
  const base = findProduct(slug)?.stock ?? 0;
  const db = await getDb();
  await changeStock(db, [{ productSlug: slug, quantity: 2 }], -1);
  expect((await stockOverrides())[slug]).toBe(base - 2);
  await db.transaction((tx) => changeStock(tx, [{ productSlug: slug, quantity: 2 }], 1));
  expect((await stockOverrides())[slug]).toBe(base);
  await changeStock(db, [{ productSlug: slug, quantity: base + 5 }], -1);
  expect((await stockOverrides())[slug]).toBe(0);
  // 목록에 없는 상품은 건너뛴다.
  await changeStock(db, [{ productSlug: "no-such-product", quantity: 1 }], -1);
  expect((await stockOverrides())["no-such-product"]).toBeUndefined();
});
