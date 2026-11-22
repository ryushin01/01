import { findProduct, salePrice } from "@01/catalog";
import { z } from "zod";

export const MAX_QUANTITY = 9;
export const FREE_SHIPPING_FROM = 50000;
export const SHIPPING_FEE = 3000;

export const cartLineSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
});
export type CartLine = z.infer<typeof cartLineSchema>;
export const cartSchema = z.array(cartLineSchema).max(50);

/** 저장소에서 읽은 값을 검증한다. 모르는 상품·깨진 값은 버린다. */
export function parseCart(raw: unknown): CartLine[] {
  const parsed = cartSchema.safeParse(raw);
  if (!parsed.success) return [];
  return parsed.data.filter((line) => findProduct(line.slug));
}

export function addLine(lines: readonly CartLine[], slug: string, quantity = 1): CartLine[] {
  const existing = lines.find((line) => line.slug === slug);
  if (!existing) return [...lines, { slug, quantity: Math.min(quantity, MAX_QUANTITY) }];
  return lines.map((line) =>
    line.slug === slug
      ? { ...line, quantity: Math.min(line.quantity + quantity, MAX_QUANTITY) }
      : line,
  );
}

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

export interface CartTotals {
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  count: number;
}

/** 금액은 늘 상품 목록에서 다시 계산한다(브라우저 값은 믿지 않는다). */
export function cartTotals(lines: readonly CartLine[]): CartTotals {
  let subtotal = 0;
  let discounted = 0;
  let count = 0;
  for (const line of lines) {
    const product = findProduct(line.slug);
    if (!product) continue;
    subtotal += product.price * line.quantity;
    discounted += salePrice(product) * line.quantity;
    count += line.quantity;
  }
  const shippingFee = count === 0 || discounted >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FEE;
  return {
    subtotal,
    discount: subtotal - discounted,
    shippingFee,
    total: discounted + shippingFee,
    count,
  };
}
