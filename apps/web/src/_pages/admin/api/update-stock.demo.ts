/**
 * 공개 데모용 상품 재고 고치기(빌드가 update-stock.ts 대신 고른다).
 * 서버 버전과 같은 순서로 확인하고, 브라우저 데모 DB에 저장한다(이 브라우저에서만 보인다).
 */
import { findProduct } from "@/entities/product";
import { demoActions, demoSessionUser } from "@/shared/demo";
import { parseStockInput } from "../model/stock-input";

export async function updateStock(slug: unknown, stock: unknown): Promise<{ ok: boolean }> {
  if (demoSessionUser()?.role !== "admin") return { ok: false };
  const input = parseStockInput(slug, stock);
  if (!input || !findProduct(input.slug)) return { ok: false };
  demoActions.setStock(input.slug, input.stock);
  return { ok: true };
}
