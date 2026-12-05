import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getOrderOf } from "@/entities/order/index.server";
import { currentUser } from "@/shared/auth/index.server";
import { isDemo } from "@/shared/config";
import { DemoOrderDetail } from "./demo-order-detail";
import { OrderDetailView } from "./order-detail-view";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paid?: string }>;
}

/** 정적 데모 주문 번호 자리. 주문은 브라우저에서 생겨 미리 만들 수 없어, 모든 /orders/<번호>를 이 화면으로 돌린다(_redirects). */
export const DEMO_ORDER_PLACEHOLDER = "_";

export const generateStaticParams = isDemo
  ? (): Array<{ id: string }> => [{ id: DEMO_ORDER_PLACEHOLDER }]
  : undefined;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("orders");
  return { title: t("detail") };
}

export async function OrderDetailPage({ params, searchParams }: Props) {
  if (isDemo) return <DemoOrderDetail />;
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect(`/login?next=/orders/${encodeURIComponent(id)}`);
  const order = await getOrderOf(user.id, id, user.role === "admin");
  if (!order) notFound();
  return <OrderDetailView order={order} paid={(await searchParams).paid === "1"} />;
}
