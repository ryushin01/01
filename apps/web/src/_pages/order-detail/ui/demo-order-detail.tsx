"use client";

import { Stack, Text } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { demoOrderOf } from "@/entities/order";
import { useRequiredUser } from "@/shared/auth";
import { useDemoDb } from "@/shared/demo";
import { LoadingStatus } from "@/shared/ui";
import { readOrderLocation } from "../model/location";
import { OrderDetailView } from "./order-detail-view";

/**
 * 정적 데모의 주문 상세. 모든 주문 번호가 한 화면(/orders/_)으로 오므로 번호는 브라우저 주소에서 읽는다.
 */
export function DemoOrderDetail() {
  const t = useTranslations("common");
  // 주소에서 읽은 번호와 결제 완료 여부. 서버 렌더와 첫 그림에서는 null(주소를 아직 모른다)이라 하이드레이션이 어긋나지 않는다.
  const [location, setLocation] = useState<{ id: string; paid: boolean } | null>(null);
  const { ready, user } = useRequiredUser(location ? `/orders/${location.id}` : "/orders");
  const demo = useDemoDb();
  // window는 브라우저에만 있으므로 마운트 뒤(이펙트)에 읽는다.
  useEffect(() => {
    setLocation(readOrderLocation(window.location.pathname, window.location.search));
  }, []);
  if (!ready || !user || !location) {
    return (
      <Stack maxW="3xl" mx="auto" px={{ base: "4", md: "8" }}>
        <LoadingStatus />
      </Stack>
    );
  }
  const order = demoOrderOf(demo.db, user.id, location.id, user.role === "admin");
  // 없는 주문이거나 남의 주문이면 "찾을 수 없음"만 알린다.
  if (!order) {
    return (
      <Stack maxW="3xl" mx="auto" px={{ base: "4", md: "8" }} py="16">
        <Text role="alert">{t("notFound")}</Text>
      </Stack>
    );
  }
  return <OrderDetailView order={order} paid={location.paid} />;
}
