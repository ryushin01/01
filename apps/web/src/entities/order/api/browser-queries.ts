/**
 * 정적 데모용 주문 조회(브라우저 데모 DB).
 * 서버 모드의 queries.ts와 같은 모양을 돌려주어 같은 화면 컴포넌트(*-view.tsx)가 두 모드를 함께 그린다.
 * 데모 DB의 읽기 전용 사본을 받아 읽기만 하는 순수 함수다.
 */
import type { DemoDbView } from "@/shared/demo";
import { toMethod, toStatus } from "../model/status";

/**
 * 한 사용자의 주문 목록(최근 것부터)
 */
export function demoOrdersOf(db: DemoDbView, userId: string) {
  return db.orders
    .filter((order) => order.userId === userId)
    .map((order) => ({
      id: order.id,
      total: order.total,
      // 저장값의 날짜는 글자(ISO)라 Date로 바꿔 서버 모드와 타입을 맞춘다.
      createdAt: new Date(order.createdAt),
      status: toStatus(order.status),
      itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
    }))
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/**
 * 주문 한 건. 남의 주문이면 null(관리자는 볼 수 있다).
 */
export function demoOrderOf(db: DemoDbView, userId: string, orderId: string, asAdmin = false) {
  const order = db.orders.find((row) => row.id === orderId);
  if (!order || (!asAdmin && order.userId !== userId)) return null;
  return {
    ...order,
    createdAt: new Date(order.createdAt),
    status: toStatus(order.status),
    payment: order.payment ? { ...order.payment, method: toMethod(order.payment.method) } : null,
  };
}

/**
 * 관리 화면용: 최근 30일 주문과 품목(서버 adminData와 같은 모양)
 */
export function demoAdminData(db: DemoDbView, now: Date = new Date(), days = 30) {
  const since = now.getTime() - days * 86400000;
  const orders = db.orders
    .map((order) => ({ ...order, createdAt: new Date(order.createdAt) }))
    .filter((order) => order.createdAt.getTime() >= since)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  const statusOf = new Map(orders.map((order) => [order.id, order.status]));
  // 데모 DB는 품목이 주문 안에 들어 있으므로 꺼내 펴면서 주문 번호를 붙인다(서버 DB의 order_items 표와 같은 모양으로).
  const allItems = db.orders.flatMap((order) =>
    order.items.map((item) => ({ ...item, orderId: order.id })),
  );
  return {
    orders: orders.map((order) => ({
      id: order.id,
      userId: order.userId,
      total: order.total,
      createdAt: order.createdAt,
      status: toStatus(order.status),
      couponCode: order.couponCode ?? null,
      couponDiscount: order.couponDiscount ?? 0,
      customer: db.users.find((user) => user.id === order.userId)?.name ?? "-",
    })),
    items: allItems
      .filter((item) => statusOf.has(item.orderId))
      .map((item) => ({ ...item, orderStatus: statusOf.get(item.orderId) ?? "paid" })),
    allItems,
  };
}
