/**
 * 서버 모드의 주문 조회(PGlite + Drizzle). 정적 데모는 같은 모양을 돌려주는 browser-queries.ts를 쓴다.
 * Drizzle 문법: `eq(칸, 값)`은 "칸 = 값", `gte`는 "이상", `desc`는 내림차순 정렬이다.
 */
import "server-only";
import { desc, eq, gte } from "drizzle-orm";
import { getDb, schema } from "@/shared/db";
import { pointsBalance } from "../model/points";
import { toMethod, toStatus } from "../model/status";

/**
 * 한 사용자의 주문 목록(최근 것부터)과 주문마다 담긴 수량의 합.
 */
export async function listOrdersOf(userId: string) {
  const db = await getDb();
  const rows = await db.query.orders.findMany({
    where: eq(schema.orders.userId, userId),
    orderBy: desc(schema.orders.createdAt),
  });
  // 품목을 모두 읽어 주문별로 수량을 더한다(가상 쇼핑몰의 작은 데이터라 단순하게 썼다. 데이터가 많아지면 SQL의 GROUP BY로 바꿀 자리다).
  const items = await db.select().from(schema.orderItems);
  return rows.map((row) => ({
    ...row,
    status: toStatus(row.status),
    itemCount: items
      .filter((item) => item.orderId === row.id)
      .reduce((sum, item) => sum + item.quantity, 0),
  }));
}

/**
 * 주문 한 건(품목·결제 포함). 남의 주문이면 null을 돌려준다(관리자는 볼 수 있다).
 */
export async function getOrderOf(userId: string, orderId: string, asAdmin = false) {
  const db = await getDb();
  const order = await db.query.orders.findFirst({ where: eq(schema.orders.id, orderId) });
  // 주문 번호를 알아도 주인이 아니면 "없는 주문"처럼 답한다(다른 사람의 주문이 있다는 사실도 알려 주지 않는다).
  if (!order || (!asAdmin && order.userId !== userId)) return null;
  const items = await db
    .select()
    .from(schema.orderItems)
    .where(eq(schema.orderItems.orderId, orderId));
  // `const [payment] = …`: 결과 배열의 첫 번째만 꺼내는 구조 분해. 없으면 undefined다.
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

/**
 * 관리 화면용: 최근 30일 주문과 품목
 */
export async function adminData(now: Date = new Date(), days = 30) {
  const db = await getDb();
  // 86400000 = 하루를 밀리초로 쓴 값(24 × 60 × 60 × 1000)
  const since = new Date(now.getTime() - days * 86400000);
  const orders = await db
    .select()
    .from(schema.orders)
    .where(gte(schema.orders.createdAt, since))
    .orderBy(desc(schema.orders.createdAt));
  const items = await db.select().from(schema.orderItems);
  const users = await db.select({ id: schema.user.id, name: schema.user.name }).from(schema.user);
  // 주문 번호 → 상태. 품목에 "그 주문의 상태"를 붙여 취소된 주문의 품목을 집계에서 뺄 수 있게 한다.
  const statusOf = new Map(orders.map((order) => [order.id, order.status]));
  return {
    orders: orders.map((order) => ({
      ...order,
      status: toStatus(order.status),
      customer: users.find((user) => user.id === order.userId)?.name ?? "-",
    })),
    // items: 최근 30일 주문의 품목(대시보드 집계용), allItems: 전체 품목(상품별 판매량용)
    items: items
      .filter((item) => statusOf.has(item.orderId))
      .map((item) => ({ ...item, orderStatus: statusOf.get(item.orderId) ?? "paid" })),
    allItems: items,
  };
}

/**
 * 한 손님의 적립금 잔액(결제 화면에 보여 줄 값). 쓰는 쪽(place-order)도 같은 계산으로 다시 확인한다.
 */
export async function pointsBalanceOf(userId: string) {
  const db = await getDb();
  // 이 손님의 주문만 읽어 같은 계산 함수로 잔액을 구한다.
  const rows = await db.select().from(schema.orders).where(eq(schema.orders.userId, userId));
  return pointsBalance(rows, userId);
}
