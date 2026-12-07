/**
 * 장바구니의 순수 계산(저장소·React와 무관). 테스트하기 쉽고 서버의 결제 계산도 같은 함수를 쓴다.
 * 장바구니에는 "어떤 상품을 몇 개"만 담고 가격은 담지 않는다. 가격은 늘 상품 목록에서 다시 읽는다.
 */
import { findProduct, salePrice } from "@01/catalog";
import * as z from "zod/mini";

// 한 상품을 담을 수 있는 최대 수량, 무료 배송 기준 금액(원), 배송비(원)
export const MAX_QUANTITY = 9;
export const FREE_SHIPPING_FROM = 50000;
export const SHIPPING_FEE = 3000;

// 장바구니 한 줄: 상품 slug와 수량(1~9)
export const cartLineSchema = z.object({
  slug: z.string().check(z.regex(/^[a-z0-9-]+$/)),
  quantity: z.int().check(z.gte(1), z.lte(MAX_QUANTITY)),
});
export type CartLine = z.infer<typeof cartLineSchema>;
// 장바구니 전체. 줄 수를 50으로 제한해 저장값이 터무니없이 커지지 않게 한다.
export const cartSchema = z.array(cartLineSchema).check(z.maxLength(50));

/**
 * 저장소에서 읽은 값을 검사한다. 형식이 틀리면 빈 장바구니, 지금은 없는 상품(이름이 바뀌었거나 지워진 것)은 뺀다.
 */
export function parseCart(raw: unknown): CartLine[] {
  const parsed = cartSchema.safeParse(raw);
  if (!parsed.success) return [];
  return parsed.data.filter((line) => findProduct(line.slug));
}

/**
 * 상품을 담는다. 이미 있으면 수량을 더하고(최대 9), 없으면 새 줄을 붙인다.
 * 받은 배열을 고치지 않고 새 배열을 돌려준다(불변). 그래야 "바뀌었다"는 것을 스토어·React가 알아챈다.
 */
export function addLine(lines: readonly CartLine[], slug: string, quantity = 1): CartLine[] {
  const existing = lines.find((line) => line.slug === slug);
  if (!existing) return [...lines, { slug, quantity: Math.min(quantity, MAX_QUANTITY) }];
  // 그 줄만 수량을 바꾼 새 객체로 바꾸고 나머지 줄은 그대로 둔다. `{ ...line, quantity }`는 line을 복사하며 quantity만 덮어쓴다.
  return lines.map((line) =>
    line.slug === slug
      ? { ...line, quantity: Math.min(line.quantity + quantity, MAX_QUANTITY) }
      : line,
  );
}

/**
 * 수량을 정한다. 0 이하면 그 줄을 지운다.
 */
export function setQuantity(
  lines: readonly CartLine[],
  slug: string,
  quantity: number,
): CartLine[] {
  if (quantity <= 0) return lines.filter((line) => line.slug !== slug);
  return lines.map((line) =>
    line.slug === slug ? { ...line, quantity: Math.min(quantity, MAX_QUANTITY) } : line,
  );
}

/**
 * 금액 요약: 정가 합계, 할인액, 배송비, 결제할 금액, 총 수량
 */
export interface CartTotals {
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  count: number;
}

/**
 * 장바구니 금액을 계산한다. 금액은 늘 상품 목록에서 다시 계산한다(브라우저가 보낸 금액은 믿지 않는다).
 */
export function cartTotals(lines: readonly CartLine[]): CartTotals {
  let subtotal = 0;
  let discounted = 0;
  let count = 0;
  for (const line of lines) {
    const product = findProduct(line.slug);
    // 목록에 없는 상품은 건너뛴다.
    if (!product) continue;
    subtotal += product.price * line.quantity;
    discounted += salePrice(product) * line.quantity;
    count += line.quantity;
  }
  // 빈 장바구니는 배송비 0, 할인가 합계가 5만 원 이상이면 무료 배송
  const shippingFee = count === 0 || discounted >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
  return {
    subtotal,
    discount: subtotal - discounted,
    shippingFee,
    total: discounted + shippingFee,
    count,
  };
}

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
