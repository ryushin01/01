/**
 * 공개 데모용 상품 이름·정가 고치기(빌드가 update-product.ts 대신 고른다).
 * 서버 버전과 같은 순서로 확인하고, 브라우저 데모 DB에 저장한다(이 브라우저에서만 보인다).
 */
import { findProduct } from "@/entities/product";
import { demoActions, demoSessionUser } from "@/shared/demo";
import { parseProductInput } from "../model/product-input";

export async function updateProduct(
  slug: unknown,
  name: unknown,
  price: unknown,
): Promise<{ ok: boolean }> {
  if (demoSessionUser()?.role !== "admin") return { ok: false };
  const input = parseProductInput(slug, name, price);
  if (!input.ok || !findProduct(input.slug)) return { ok: false };
  demoActions.setProduct(input.slug, input.name, input.price);
  return { ok: true };
}
