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

/** 정적 데모의 주문 상세: 모든 주문 번호가 한 화면으로 오므로 번호는 브라우저 주소에서 읽는다. */
export function DemoOrderDetail() {
  const t = useTranslations("common");
  const [location, setLocation] = useState<{ id: string; paid: boolean } | null>(null);
  const { ready, user } = useRequiredUser(location ? `/orders/${location.id}` : "/orders");
  const demo = useDemoDb();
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
  if (!order) {
    return (
      <Stack maxW="3xl" mx="auto" px={{ base: "4", md: "8" }} py="16">
        <Text role="alert">{t("notFound")}</Text>
      </Stack>
    );
  }
  return <OrderDetailView order={order} paid={location.paid} />;
}
