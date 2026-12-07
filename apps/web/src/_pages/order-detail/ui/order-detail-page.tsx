/**
 * 주문 상세 화면(`/orders/<주문 번호>`).
 */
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

// 정적 데모의 주문 번호 자리. 주문은 브라우저에서 생기므로 주소를 미리 만들 수 없다.
// 그래서 `/orders/_` 한 화면만 만들어 두고, 호스트의 규칙(out/_redirects)이 모든 `/orders/ord-*`를 이 화면으로 보낸다.
export const DEMO_ORDER_PLACEHOLDER = "_";

export const generateStaticParams = isDemo
  ? (): Array<{ id: string }> => [{ id: DEMO_ORDER_PLACEHOLDER }]
  : undefined;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("orders");
  return { title: t("detail") };
}

export async function OrderDetailPage({ params, searchParams }: Props) {
  // 정적 데모: 브라우저가 주소에서 번호를 읽고 데모 DB에서 주문을 찾는다.
  if (isDemo) return <DemoOrderDetail />;
  const { id } = await params;
  const user = await currentUser();
  // 서버 모드: 로그인 확인 → 주문 조회(남의 주문이면 null) → 없으면 404
  if (!user) redirect(`/login?next=/orders/${encodeURIComponent(id)}`);
  const order = await getOrderOf(user.id, id, user.role === "admin");
  if (!order) notFound();
  return <OrderDetailView order={order} paid={(await searchParams).paid === "1"} />;
}
