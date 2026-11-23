import "server-only";
import { desc, eq, gte } from "drizzle-orm";
import { isDemo } from "@/shared/config";
import { getDb, schema } from "@/shared/db";
import { toMethod, toStatus } from "../model/status";
import { restoreDemoOrdersFor } from "./demo-cookie";

export async function listOrdersOf(userId: string) {
  if (isDemo) await restoreDemoOrdersFor(userId);
  const db = await getDb();
  const rows = await db.query.orders.findMany({
    where: eq(schema.orders.userId, userId),
    orderBy: desc(schema.orders.createdAt),
  });
  const items = await db.select().from(schema.orderItems);
  return rows.map((row) => ({
    ...row,
    status: toStatus(row.status),
    itemCount: items
      .filter((item) => item.orderId === row.id)
      .reduce((sum, item) => sum + item.quantity, 0),
  }));
}

export async function getOrderOf(userId: string, orderId: string, asAdmin = false) {
  if (isDemo) await restoreDemoOrdersFor(userId);
  const db = await getDb();
  const order = await db.query.orders.findFirst({ where: eq(schema.orders.id, orderId) });
  if (!order || (!asAdmin && order.userId !== userId)) return null;
  const items = await db
    .select()
    .from(schema.orderItems)
    .where(eq(schema.orderItems.orderId, orderId));
  const [payment] = await db
    .select()
    .from(schema.payments)
    .where(eq(schema.payments.orderId, orderId));
  return {
    ...order,
    status: toStatus(order.status),
    items,
    payment: payment ? { ...payment, method: toMethod(payment.method) } : null,
  };
}

/** 관리 화면용: 최근 30일 주문과 품목 */
export async function adminData(now: Date = new Date()) {
  const db = await getDb();
  const since = new Date(now.getTime() - 30 * 86400000);
  const orders = await db
    .select()
    .from(schema.orders)
    .where(gte(schema.orders.createdAt, since))
    .orderBy(desc(schema.orders.createdAt));
  const items = await db.select().from(schema.orderItems);
  const users = await db.select({ id: schema.user.id, name: schema.user.name }).from(schema.user);
  const statusOf = new Map(orders.map((order) => [order.id, order.status]));
  return {
    orders: orders.map((order) => ({
      ...order,
      status: toStatus(order.status),
      customer: users.find((user) => user.id === order.userId)?.name ?? "-",
    })),
    items: items
      .filter((item) => statusOf.has(item.orderId))
      .map((item) => ({ ...item, orderStatus: statusOf.get(item.orderId) ?? "paid" })),
    allItems: items,
  };
}
