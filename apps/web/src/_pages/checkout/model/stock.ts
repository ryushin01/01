/**
 * 주문을 받기 전의 재고 확인. 결제 화면의 주문 넣기(서버 액션과 공개 데모 구현)에서만 쓰므로 이 페이지 슬라이스에 둔다.
 */
import { findProduct } from "@01/catalog";
import type { CartLine } from "@/entities/cart";
import { stockOf } from "@/entities/product";

/**
 * 재고보다 많이 담은 줄의 상품 slug 목록. 비어 있으면 모두 살 수 있다.
 * 화면은 품절 상품의 담기 버튼을 막지만, 요청은 화면을 거치지 않고도 보낼 수 있으므로 주문을 받는 쪽이 다시 확인한다.
 * 같은 상품이 여러 줄로 나뉘어 와도 합친 수량으로 본다. `find`는 테스트에서 가짜 상품 목록을 넣는 자리다.
 */
export function shortOfStock(
  lines: readonly CartLine[],
  find: (slug: string) => { stock: number } | undefined = findProduct,
): string[] {
  // 상품별 수량 합계
  const wanted = new Map<string, number>();
  for (const line of lines) wanted.set(line.slug, (wanted.get(line.slug) ?? 0) + line.quantity);
  const short: string[] = [];
  for (const [slug, quantity] of wanted) {
    const product = find(slug);
    // 목록에 없는 상품은 금액 계산(cartTotals)에서도 빠지므로 여기서도 건너뛴다.
    if (product && quantity > product.stock) short.push(slug);
  }
  return short;
}

/**
 * 관리자가 고친 재고(overrides)를 반영해 상품의 재고를 찾는 함수를 만든다. shortOfStock의 `find` 자리에 넘긴다.
 */
export function stockFinder(overrides: Readonly<Record<string, number>>) {
  return (slug: string): { stock: number } | undefined => {
    const product = findProduct(slug);
    return product ? { stock: stockOf(product, overrides) } : undefined;
  };
}
