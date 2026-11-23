import { describe, expect, test } from "bun:test";
import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import {
  type DemoOrder,
  decodeDemoOrders,
  encodeDemoOrders,
  mergeDemoOrders,
  restoreDemoOrders,
  snapshotDemoOrder,
} from "./demo-orders";
import { migrate } from "./migrate";
import * as schema from "./schema";

async function freshDb() {
  const client = await PGlite.create("memory://");
  await migrate(client);
  const db = drizzle({ client, schema });
  await db.insert(schema.user).values([
    { id: "u1", name: "손님", email: "u1@example.com" },
    { id: "u2", name: "다른 손님", email: "u2@example.com" },
  ]);
  return db;
}

function order(id: string, userId = "u1", extra: Partial<DemoOrder> = {}): DemoOrder {
  return {
    id,
    userId,
    status: "paid",
    subtotal: 90000,
    discount: 9000,
    shippingFee: 0,
    total: 81000,
    recipient: "홍길동",
    phone: "010-1234-5678",
    postcode: "04524",
    address: "서울특별시 중구 세종대로 110",
    memo: null,
    createdAt: "2026-11-23T08:00:00.000Z",
    items: [
      {
        productSlug: "orbit-01-black",
        category: "sunglasses",
        name: "오르빗 01 블랙",
        unitPrice: 90000,
        salePrice: 81000,
        quantity: 1,
      },
    ],
    payment: {
      id: `pay-${id}`,
      provider: "mock",
      method: "card",
      amount: 81000,
      cardLast4: "4242",
      transactionKey: `tx-${id}`,
    },
    ...extra,
  };
}

describe("데모 주문 쿠키 직렬화", () => {
  test("주문을 인코딩했다가 그대로 되돌린다", () => {
    const orders = [order("ord-1"), order("ord-2")];
    expect(decodeDemoOrders(encodeDemoOrders(orders))).toEqual(orders);
  });

  test("쿠키 크기를 넘으면 오래된 주문부터 뺀다", () => {
    const orders = Array.from({ length: 12 }, (_, index) =>
      order(`ord-${index}`, "u1", { address: "가".repeat(150), recipient: "나".repeat(50) }),
    );
    const encoded = encodeDemoOrders(orders);
    expect(encoded.length).toBeLessThanOrEqual(3600);
    const kept = decodeDemoOrders(encoded);
    expect(kept.length).toBeGreaterThan(0);
    expect(kept[0]?.id).toBe("ord-0");
  });

  test("망가진 값은 빈 목록이 된다", () => {
    expect(decodeDemoOrders(undefined)).toEqual([]);
    expect(decodeDemoOrders("%%%")).toEqual([]);
    expect(decodeDemoOrders(Buffer.from('[{"id":"x"}]').toString("base64url"))).toEqual([]);
  });

  test("같은 주문은 한 번만 두고 새 주문을 맨 앞에 둔다", () => {
    const merged = mergeDemoOrders([order("ord-1"), order("ord-2")], order("ord-2"));
    expect(merged.map((item) => item.id)).toEqual(["ord-2", "ord-1"]);
  });
});

describe("다른 인스턴스 DB로 주문 되살리기", () => {
  test("DB에 없는 주문과 품목·결제를 채운다", async () => {
    const db = await freshDb();
    await restoreDemoOrders(db, "u1", [order("ord-1")]);
    const [row] = await db.select().from(schema.orders).where(eq(schema.orders.id, "ord-1"));
    expect(row?.total).toBe(81000);
    expect(await db.select().from(schema.orderItems)).toHaveLength(1);
    expect(await db.select().from(schema.payments)).toHaveLength(1);
  });

  test("두 번 되살려도 중복되지 않는다", async () => {
    const db = await freshDb();
    await restoreDemoOrders(db, "u1", [order("ord-1")]);
    await restoreDemoOrders(db, "u1", [order("ord-1")]);
    expect(await db.select().from(schema.orders)).toHaveLength(1);
    expect(await db.select().from(schema.orderItems)).toHaveLength(1);
  });

  test("다른 사용자의 주문은 되살리지 않는다", async () => {
    const db = await freshDb();
    await restoreDemoOrders(db, "u1", [order("ord-9", "u2")]);
    expect(await db.select().from(schema.orders)).toHaveLength(0);
  });

  test("DB의 주문을 스냅숏으로 만들면 되살린 주문과 같다", async () => {
    const source = await freshDb();
    await restoreDemoOrders(source, "u1", [order("ord-1")]);
    const snapshot = await snapshotDemoOrder(source, "ord-1");
    expect(snapshot).toEqual(order("ord-1"));
    const target = await freshDb();
    await restoreDemoOrders(target, "u1", snapshot ? [snapshot] : []);
    expect(await snapshotDemoOrder(target, "ord-1")).toEqual(snapshot);
  });
});
