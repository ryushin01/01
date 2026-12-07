"use client";

import { pointsBalance } from "@/entities/order";
import { useRequiredUser } from "@/shared/auth";
import { useDemoDb } from "@/shared/demo";
import { LoadingStatus } from "@/shared/ui";
import { CheckoutForm } from "./checkout-form";

/**
 * 정적 데모의 주문서. 브라우저 데모 세션을 읽어 로그인하지 않았으면 로그인 화면으로 보내고, 읽는 동안에는 로딩 안내를 보여 준다.
 */
export function DemoCheckout() {
  const { ready, user } = useRequiredUser("/checkout");
  const demo = useDemoDb();
  if (!ready || !user) return <LoadingStatus />;
  return (
    <CheckoutForm defaultName={user.name} pointsBalance={pointsBalance(demo.db.orders, user.id)} />
  );
}
