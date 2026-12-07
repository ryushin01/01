"use client";

import { Stack } from "@chakra-ui/react";
import { demoOrdersOf } from "@/entities/order";
import { useRequiredUser } from "@/shared/auth";
import { useDemoDb } from "@/shared/demo";
import { LoadingStatus } from "@/shared/ui";
import { OrdersView } from "./orders-view";

/**
 * 정적 데모의 주문 목록. 브라우저 데모 DB에서 이 손님의 주문을 읽는다(로그인하지 않았으면 로그인 화면으로).
 */
export function DemoOrders() {
  const { ready, user } = useRequiredUser("/orders");
  const demo = useDemoDb();
  if (!ready || !user) {
    return (
      <Stack maxW="5xl" mx="auto" px={{ base: "4", md: "8" }}>
        <LoadingStatus />
      </Stack>
    );
  }
  return <OrdersView orders={demoOrdersOf(demo.db, user.id)} />;
}
