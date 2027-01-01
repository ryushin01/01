/**
 * 관리자가 고친 상품 이름·정가. 코드의 상품 목록은 그대로 두고, 그 위에 고친 값만 얹는다.
 * 서버 모드는 DB(product_overrides), 공개 데모는 브라우저 데모 DB에서 읽은 값을 넘긴다.
 */
import { PRODUCTS } from "./products";
import type { Product } from "./schema";

export interface ProductEdit {
  name: string;
  price: number;
}

/** slug → 고친 값. 고친 적 없는 상품은 들어 있지 않다. */
export type ProductEdits = Readonly<Record<string, Readonly<ProductEdit>>>;

/** 고친 값을 얹은 상품. 고치는 이름은 한국어 이름 하나라 영어 이름은 그대로 둔다. */
export function applyEdit(product: Product, edits: ProductEdits): Product {
  const edit = edits[product.slug];
  if (!edit) return product;
  return { ...product, name: { ...product.name, ko: edit.name }, price: edit.price };
}

/** 고친 값을 얹은 상품 목록(순서는 코드의 목록과 같다) */
export function editedCatalog(edits: ProductEdits): readonly Product[] {
  return Object.keys(edits).length === 0
    ? PRODUCTS
    : PRODUCTS.map((product) => applyEdit(product, edits));
}
