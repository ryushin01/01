import { PRODUCTS, salePrice } from "@01/catalog";
import { hashPassword } from "better-auth/crypto";
import { count } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { DEMO_ACCOUNTS } from "../config/env";
import * as schema from "./schema";

type AnyDb = PgDatabase<PgQueryResultHKT, typeof schema>;

/** 같은 시드면 같은 값을 내는 난수(시드 데이터를 매번 같게) */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

const SHOPPERS = [
  "김하늘",
  "이도윤",
  "박서준",
  "최유나",
  "정민재",
  "강지우",
  "윤채원",
  "조현우",
  "한서연",
  "임태오",
];

const STATUSES = ["paid", "preparing", "shipped", "delivered", "delivered", "delivered"] as const;

/** 데모 계정, 가상 손님, 지난 30일 주문을 넣는다. 이미 있으면 건너뛴다. */
export async function seedDemo(db: AnyDb, now: Date = new Date()): Promise<void> {
  const [existing] = await db.select({ value: count() }).from(schema.user);
  if ((existing?.value ?? 0) > 0) return;

  const random = seededRandom(20261122);
  const users: Array<typeof schema.user.$inferInsert> = [
    {
      id: "demo-customer",
      name: DEMO_ACCOUNTS.customer.name,
      email: DEMO_ACCOUNTS.customer.email,
      role: "customer",
      emailVerified: true,
    },
    {
      id: "demo-admin",
      name: DEMO_ACCOUNTS.admin.name,
      email: DEMO_ACCOUNTS.admin.email,
      role: "admin",
      emailVerified: true,
    },
    ...SHOPPERS.map((name, index) => ({
      id: `shopper-${index + 1}`,
      name,
      email: `shopper${index + 1}@example.com`,
      role: "customer",
      emailVerified: true,
    })),
  ];
  await db.insert(schema.user).values(users);
  await db.insert(schema.account).values([
    {
      id: "demo-customer-credential",
      accountId: "demo-customer",
      providerId: "credential",
      userId: "demo-customer",
      password: await hashPassword(DEMO_ACCOUNTS.customer.password),
    },
    {
      id: "demo-admin-credential",
      accountId: "demo-admin",
      providerId: "credential",
      userId: "demo-admin",
      password: await hashPassword(DEMO_ACCOUNTS.admin.password),
    },
  ]);

  const orderRows: Array<typeof schema.orders.$inferInsert> = [];
  const itemRows: Array<typeof schema.orderItems.$inferInsert> = [];
  const paymentRows: Array<typeof schema.payments.$inferInsert> = [];
  const day = 24 * 60 * 60 * 1000;

  for (let index = 0; index < 72; index += 1) {
    const daysAgo = Math.floor(random() * 30);
    const createdAt = new Date(now.getTime() - daysAgo * day - Math.floor(random() * day));
    // 데모 손님에게는 최근 주문 3건을 준다.
    const userId =
      index < 3 ? "demo-customer" : `shopper-${1 + Math.floor(random() * SHOPPERS.length)}`;
    const orderId = `ord-${String(index + 1).padStart(4, "0")}`;
    const lineCount = 1 + Math.floor(random() * 3);
    let subtotal = 0;
    let discounted = 0;
    for (let line = 0; line < lineCount; line += 1) {
      const product = PRODUCTS[Math.floor(random() * PRODUCTS.length)];
      if (!product) continue;
      const quantity = 1 + Math.floor(random() * 2);
      subtotal += product.price * quantity;
      discounted += salePrice(product) * quantity;
      itemRows.push({
        orderId,
        productSlug: product.slug,
        category: product.category,
        name: product.name.ko,
        unitPrice: product.price,
        salePrice: salePrice(product),
        quantity,
      });
    }
    const shippingFee = discounted >= 50000 ? 0 : 3000;
    const total = discounted + shippingFee;
    const status =
      daysAgo > 5 ? "delivered" : (STATUSES[Math.floor(random() * STATUSES.length)] ?? "paid");
    orderRows.push({
      id: orderId,
      userId,
      status,
      subtotal,
      discount: subtotal - discounted,
      shippingFee,
      total,
      recipient: users.find((row) => row.id === userId)?.name ?? "손님",
      phone: "010-0000-0000",
      postcode: "04524",
      address: "서울특별시 중구 세종대로 110 (가상 주소)",
      memo: null,
      createdAt,
    });
    paymentRows.push({
      id: `pay-${orderId}`,
      orderId,
      userId,
      provider: "mock",
      method: random() > 0.3 ? "card" : "easy",
      status: "approved",
      amount: total,
      cardLast4: "4242",
      transactionKey: `test_${orderId}`,
      createdAt,
    });
  }

  await db.insert(schema.orders).values(orderRows);
  await db.insert(schema.orderItems).values(itemRows);
  await db.insert(schema.payments).values(paymentRows);
}
