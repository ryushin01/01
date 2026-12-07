/**
 * 주문 내역 화면(`/orders`). 같은 표(OrdersView)를 서버 모드는 서버 DB로, 정적 데모는 브라우저 데모 DB로 그린다.
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { listOrdersOf } from "@/entities/order/index.server";
import { currentUser } from "@/shared/auth/index.server";
import { isDemo } from "@/shared/config";
import { DemoOrders } from "./demo-orders";
import { OrdersView } from "./orders-view";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("orders");
  return { title: t("title") };
}

export async function OrdersPage() {
  if (isDemo) return <DemoOrders />;
  const user = await currentUser();
  if (!user) redirect("/login?next=/orders");
  return <OrdersView orders={await listOrdersOf(user.id)} />;
}
