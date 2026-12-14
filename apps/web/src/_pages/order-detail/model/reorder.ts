/**
 * "같은 상품 다시 담기"의 규칙. 주문 품목 가운데 지금도 팔고 재고가 있는 것만 장바구니에 담을 수 있다.
 */
import { MAX_QUANTITY } from "@/entities/cart";
import { findProduct } from "@/entities/product";

export interface ReorderPlan {
  // 담을 줄(수량은 재고와 한 상품 최대 수량 안으로 줄인다)
  lines: { slug: string; quantity: number }[];
  // 담지 못한 품목 수(지워진 상품이거나 품절)
  skipped: number;
}

/**
 * stockOf: 그 상품의 지금 재고(공개 데모는 관리 화면에서 고친 값이 있을 수 있어 화면이 넘겨 준다).
 */
export function planReorder(
  items: ReadonlyArray<{ productSlug: string; quantity: number }>,
  stockOf: (slug: string, catalogStock: number) => number,
): ReorderPlan {
  const lines: ReorderPlan["lines"] = [];
  let skipped = 0;
  for (const item of items) {
    const product = findProduct(item.productSlug);
    const stock = product ? stockOf(product.slug, product.stock) : 0;
    if (!product || stock <= 0) {
      skipped += 1;
      continue;
    }
    lines.push({ slug: product.slug, quantity: Math.min(item.quantity, stock, MAX_QUANTITY) });
  }
  return { lines, skipped };
}
