import { eq } from "drizzle-orm";
import { z } from "zod";
import type { Database } from "./client";
import * as schema from "./schema";

/**
 * 데모(메모리 DB)는 서버리스 인스턴스마다 DB가 따로라, 한 인스턴스에서 낸 주문을 다른 인스턴스가 모른다.
 * 주문을 사용자 쿠키에 함께 담아 두었다가, 다른 인스턴스가 그 쿠키로 자기 DB에 주문을 되살린다.
 * 데모 전용이며 서명하지 않으므로 값은 항상 zod로 검증하고, 지금 로그인한 사용자의 주문만 되살린다.
 */
const itemSchema = z.object({
  productSlug: z.string().max(80),
  category: z.string().max(40),
  name: z.string().max(120),
  unitPrice: z.number().int().nonnegative(),
  salePrice: z.number().int().nonnegative(),
  quantity: z.number().int().positive().max(99),
});

const paymentSchema = z.object({
  id: z.string().max(80),
  provider: z.string().max(20),
  method: z.string().max(20),
  amount: z.number().int().nonnegative(),
  cardLast4: z.string().max(4).nullable(),
  transactionKey: z.string().max(80),
});

export const demoOrderSchema = z.object({
  id: z.string().regex(/^ord-[\w-]{1,40}$/),
  userId: z.string().max(80),
  status: z.string().max(20),
  subtotal: z.number().int().nonnegative(),
  discount: z.number().int().nonnegative(),
  shippingFee: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  recipient: z.string().max(60),
  phone: z.string().max(20),
  postcode: z.string().max(10),
  address: z.string().max(160),
  memo: z.string().max(200).nullable(),
  createdAt: z.iso.datetime(),
  items: z.array(itemSchema).max(20),
  payment: paymentSchema.nullable(),
});

export type DemoOrder = z.infer<typeof demoOrderSchema>;

/** 쿠키 하나는 4 KB 안이어야 해서, 인코딩한 값이 이 길이를 넘으면 오래된 주문부터 뺀다. */
const MAX_ENCODED_LENGTH = 3600;

export function encodeDemoOrders(orders: DemoOrder[]): string {
  const kept = [...orders];
  let encoded = Buffer.from(JSON.stringify(kept)).toString("base64url");
  while (encoded.length > MAX_ENCODED_LENGTH && kept.length > 1) {
    kept.pop();
    encoded = Buffer.from(JSON.stringify(kept)).toString("base64url");
  }
  return encoded;
}

export function decodeDemoOrders(value: string | undefined): DemoOrder[] {
  if (!value) return [];
  try {
    const parsed = z
      .array(demoOrderSchema)
      .safeParse(JSON.parse(Buffer.from(value, "base64url").toString("utf8")));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

/** 새 주문을 맨 앞에 두고, 같은 주문은 한 번만 둔다(최신순). */
export function mergeDemoOrders(existing: DemoOrder[], added: DemoOrder): DemoOrder[] {
  return [added, ...existing.filter((order) => order.id !== added.id)];
}

/** DB에 있는 주문을 쿠키에 담을 스냅숏으로 만든다. */
export async function snapshotDemoOrder(db: Database, orderId: string): Promise<DemoOrder | null> {
  const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId));
  if (!order) return null;
  const items = await db
    .select()
    .from(schema.orderItems)
    .where(eq(schema.orderItems.orderId, orderId));
  const [payment] = await db
    .select()
    .from(schema.payments)
    .where(eq(schema.payments.orderId, orderId));
  return {
    id: order.id,
    userId: order.userId,
    status: order.status,
    subtotal: order.subtotal,
    discount: order.discount,
    shippingFee: order.shippingFee,
    total: order.total,
    recipient: order.recipient,
    phone: order.phone,
    postcode: order.postcode,
    address: order.address,
    memo: order.memo,
    createdAt: order.createdAt.toISOString(),
    items: items.map((item) => ({
      productSlug: item.productSlug,
      category: item.category,
      name: item.name,
      unitPrice: item.unitPrice,
      salePrice: item.salePrice,
      quantity: item.quantity,
    })),
    payment: payment
      ? {
          id: payment.id,
          provider: payment.provider,
          method: payment.method,
          amount: payment.amount,
          cardLast4: payment.cardLast4,
          transactionKey: payment.transactionKey,
        }
      : null,
  };
}

/** 이 DB에 없는 주문만 채운다. 다른 사용자의 주문은 건너뛴다. */
export async function restoreDemoOrders(
  db: Database,
  userId: string,
  orders: DemoOrder[],
): Promise<void> {
  for (const order of orders) {
    if (order.userId !== userId) continue;
    const [found] = await db
      .select({ id: schema.orders.id })
      .from(schema.orders)
      .where(eq(schema.orders.id, order.id));
    if (found) continue;
    await db.transaction(async (tx) => {
      await tx.insert(schema.orders).values({
        id: order.id,
        userId: order.userId,
        status: order.status,
        subtotal: order.subtotal,
        discount: order.discount,
        shippingFee: order.shippingFee,
        total: order.total,
        recipient: order.recipient,
        phone: order.phone,
        postcode: order.postcode,
        address: order.address,
        memo: order.memo,
        createdAt: new Date(order.createdAt),
      });
      if (order.items.length > 0) {
        await tx
          .insert(schema.orderItems)
          .values(order.items.map((item) => ({ orderId: order.id, ...item })));
      }
      if (order.payment) {
        await tx.insert(schema.payments).values({
          id: order.payment.id,
          orderId: order.id,
          userId: order.userId,
          provider: order.payment.provider,
          method: order.payment.method,
          status: "approved",
          amount: order.payment.amount,
          cardLast4: order.payment.cardLast4,
          transactionKey: order.payment.transactionKey,
        });
      }
    });
  }
}
