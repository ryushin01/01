import { findProduct, salePrice } from "@01/catalog";
import { cartTotals } from "@/entities/cart";
import { demoActions, demoSessionUser } from "@/shared/demo";
import { mockGateway } from "../model/payment";
import { newOrderId, type PlaceOrderResult, placeOrderSchema } from "../model/schema";

/**
 * 정적 데모용 주문 만들기(빌드가 place-order.ts 대신 고른다). 서버 판과 같은 순서로
 * 로그인 확인 → 입력 검증 → 상품 목록으로 금액 다시 계산 → 시험 결제 승인 뒤에만 주문을 남긴다.
 * 주문은 이 브라우저의 데모 DB에만 남는다.
 */
export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const user = demoSessionUser();
  if (!user) return { ok: false, error: "auth" };
  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { form, lines } = parsed.data;
  const totals = cartTotals(lines);
  if (totals.count === 0) return { ok: false, error: "empty" };

  const orderId = newOrderId();
  const charge = await mockGateway.charge({
    orderId,
    amount: totals.total,
    method: form.method,
    cardNumber: form.cardNumber,
  });
  if (charge.status === "declined") return { ok: false, error: "declined" };

  demoActions.addOrder({
    id: orderId,
    userId: user.id,
    status: "paid",
    subtotal: totals.subtotal,
    discount: totals.discount,
    shippingFee: totals.shippingFee,
    total: totals.total,
    recipient: form.recipient,
    phone: form.phone,
    postcode: form.postcode,
    address: form.address,
    memo: form.memo || null,
    createdAt: new Date().toISOString(),
    items: lines.flatMap((line, index) => {
      const product = findProduct(line.slug);
      if (!product) return [];
      return [
        {
          id: index + 1,
          productSlug: product.slug,
          category: product.category,
          name: product.name.ko,
          unitPrice: product.price,
          salePrice: salePrice(product),
          quantity: line.quantity,
        },
      ];
    }),
    payment: {
      id: `pay-${orderId}`,
      provider: mockGateway.name,
      method: form.method,
      amount: totals.total,
      cardLast4: charge.cardLast4,
      transactionKey: charge.transactionKey,
    },
  });
  return { ok: true, orderId };
}
