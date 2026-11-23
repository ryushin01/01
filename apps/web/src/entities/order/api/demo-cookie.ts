import "server-only";
import { cookies } from "next/headers";
import {
  decodeDemoOrders,
  encodeDemoOrders,
  getDb,
  mergeDemoOrders,
  restoreDemoOrders,
  snapshotDemoOrder,
} from "@/shared/db";

const COOKIE = "zo_demo_orders";

/** 데모 전용: 방금 낸 주문을 쿠키에 담아, 다른 서버 인스턴스도 이 주문을 알 수 있게 한다. */
export async function rememberDemoOrder(orderId: string): Promise<void> {
  const order = await snapshotDemoOrder(await getDb(), orderId);
  if (!order) return;
  const jar = await cookies();
  const merged = mergeDemoOrders(decodeDemoOrders(jar.get(COOKIE)?.value), order);
  jar.set(COOKIE, encodeDemoOrders(merged), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 7,
  });
}

/** 데모 전용: 쿠키에 있는 이 사용자의 주문 중 이 인스턴스 DB에 없는 것을 채운다. */
export async function restoreDemoOrdersFor(userId: string): Promise<void> {
  const jar = await cookies();
  const orders = decodeDemoOrders(jar.get(COOKIE)?.value);
  if (orders.length > 0) await restoreDemoOrders(await getDb(), userId, orders);
}
