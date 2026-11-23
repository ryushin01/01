"use server";

import { findProduct, salePrice } from "@01/catalog";
import { cartTotals } from "@/entities/cart";
import { rememberDemoOrder } from "@/entities/order/index.server";
import { currentUser } from "@/shared/auth/index.server";
import { isDemo } from "@/shared/config";
import { getDb, schema } from "@/shared/db";
import { mockGateway } from "../model/payment";
import { digitsOnly, placeOrderSchema } from "../model/schema";

export type PlaceOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; error: "auth" | "invalid" | "empty" | "declined" };

function newOrderId(): string {
  const date = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  return `ord-${date}-${crypto.randomUUID().slice(0, 8)}`;
}

/** 주문 만들기: 금액은 서버에서 상품 목록으로 다시 계산하고, 시험 결제 승인 뒤에만 주문을 남긴다. */
export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const user = await currentUser();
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
  const db = await getDb();
  if (charge.status === "declined") {
    await db.insert(schema.payments).values({
      id: `pay-${orderId}`,
      orderId: null,
      userId: user.id,
      provider: mockGateway.name,
      method: form.method,
      status: "declined",
      amount: totals.total,
      cardLast4: digitsOnly(form.cardNumber ?? "").slice(-4) || null,
      transactionKey: charge.transactionKey,
      failureReason: charge.reason,
    });
    return { ok: false, error: "declined" };
  }

  await db.transaction(async (tx) => {
    await tx.insert(schema.orders).values({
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
    });
    await tx.insert(schema.orderItems).values(
      lines.flatMap((line) => {
        const product = findProduct(line.slug);
        if (!product) return [];
        return [
          {
            orderId,
            productSlug: product.slug,
            category: product.category,
            name: product.name.ko,
            unitPrice: product.price,
            salePrice: salePrice(product),
            quantity: line.quantity,
          },
        ];
      }),
    );
    await tx.insert(schema.payments).values({
      id: `pay-${orderId}`,
      orderId,
      userId: user.id,
      provider: mockGateway.name,
      method: form.method,
      status: "approved",
      amount: totals.total,
      cardLast4: charge.cardLast4,
      transactionKey: charge.transactionKey,
    });
  });
  if (isDemo) await rememberDemoOrder(orderId);
  return { ok: true, orderId };
}
