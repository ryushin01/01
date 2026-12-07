/**
 * 공개 데모의 시드 데이터(같은 시드면 항상 같은 값).
 * - 쿠폰: 관리 화면의 쿠폰 집계가 비지 않게 손님 주문 몇 건에 ZERO01(상품 5만 원 이상 1만 원)을 붙인다. 난수를 쓰지 않아 다른 값은 그대로이고, 데모 손님(앞 3건)은 쿠폰을 직접 써 볼 수 있게 비워 둔다.
 * - 적립금: 결제 금액의 1%를 적립한다(entities/order의 earnedPoints와 같은 규칙. shared는 위 층을 가져올 수 없어 여기서 직접 계산한다).
 */
import { PRODUCTS, salePrice } from "@01/catalog";
import { DEMO_ACCOUNTS } from "../config/env";
import type { DemoDb, DemoOrder, DemoUser } from "./schema";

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

/** 데모 시드: 데모 계정 둘, 가상 손님 열 명, 지난 30일 주문 72건(데모 손님에게 최근 3건). */
export function buildDemoSeed(now: Date = new Date()): DemoDb {
  const random = seededRandom(20261122);
  const users: DemoUser[] = [
    {
      id: "demo-customer",
      name: DEMO_ACCOUNTS.customer.name,
      email: DEMO_ACCOUNTS.customer.email,
      role: "customer",
      passwordHash: null,
    },
    {
      id: "demo-admin",
      name: DEMO_ACCOUNTS.admin.name,
      email: DEMO_ACCOUNTS.admin.email,
      role: "admin",
      passwordHash: null,
    },
    ...SHOPPERS.map(
      (name, index): DemoUser => ({
        id: `shopper-${index + 1}`,
        name,
        email: `shopper${index + 1}@example.com`,
        role: "customer",
        passwordHash: null,
      }),
    ),
  ];

  const orders: DemoOrder[] = [];
  const day = 24 * 60 * 60 * 1000;
  let itemId = 0;

  for (let index = 0; index < 72; index += 1) {
    const daysAgo = Math.floor(random() * 30);
    const createdAt = new Date(now.getTime() - daysAgo * day - Math.floor(random() * day));
    const userId =
      index < 3 ? "demo-customer" : `shopper-${1 + Math.floor(random() * SHOPPERS.length)}`;
    const orderId = `ord-${String(index + 1).padStart(4, "0")}`;
    const lineCount = 1 + Math.floor(random() * 3);
    const items: DemoOrder["items"] = [];
    let subtotal = 0;
    let discounted = 0;
    for (let line = 0; line < lineCount; line += 1) {
      const product = PRODUCTS[Math.floor(random() * PRODUCTS.length)];
      if (!product) continue;
      const quantity = 1 + Math.floor(random() * 2);
      subtotal += product.price * quantity;
      discounted += salePrice(product) * quantity;
      itemId += 1;
      items.push({
        id: itemId,
        productSlug: product.slug,
        category: product.category,
        name: product.name.ko,
        unitPrice: product.price,
        salePrice: salePrice(product),
        quantity,
      });
    }
    const shippingFee = discounted >= 50000 ? 0 : 3000;
    const couponDiscount = index >= 3 && index % 6 === 0 && discounted >= 50000 ? 10000 : 0;
    const total = discounted + shippingFee - couponDiscount;
    const status =
      daysAgo > 5 ? "delivered" : (STATUSES[Math.floor(random() * STATUSES.length)] ?? "paid");
    const method = random() > 0.3 ? "card" : "easy";
    orders.push({
      id: orderId,
      userId,
      status,
      subtotal,
      discount: subtotal - discounted + couponDiscount,
      shippingFee,
      total,
      recipient: users.find((row) => row.id === userId)?.name ?? "손님",
      phone: "010-0000-0000",
      postcode: "04524",
      address: "서울특별시 중구 세종대로 110 (가상 주소)",
      memo: null,
      couponCode: couponDiscount > 0 ? "ZERO01" : null,
      couponDiscount,
      pointsUsed: 0,
      pointsEarned: Math.floor(total / 100),
      createdAt: createdAt.toISOString(),
      items,
      payment: {
        id: `pay-${orderId}`,
        provider: "mock",
        method,
        amount: total,
        cardLast4: "4242",
        transactionKey: `test_${orderId}`,
      },
    });
  }

  return { version: 1, users, orders, stock: {} };
}
