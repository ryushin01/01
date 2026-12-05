"use client";

import { Stack } from "@chakra-ui/react";
import { useState } from "react";
import { demoAdminData } from "@/entities/order";
import { useRequiredUser } from "@/shared/auth";
import { useDemoDb } from "@/shared/demo";
import { LoadingStatus } from "@/shared/ui";
import { ADMIN_PATHS, AdminDenied, type AdminSection, AdminShell } from "./admin-shell";
import { AdminSectionView } from "./admin-views";

/** 정적 데모의 관리 화면: 브라우저 데모 세션이 관리자일 때 브라우저 데모 DB로 그린다. */
export function DemoAdmin({ current }: { current: AdminSection }) {
  const { ready, user } = useRequiredUser(ADMIN_PATHS[current]);
  const demo = useDemoDb();
  const [now] = useState(() => new Date());
  if (!ready || !user) {
    return (
      <Stack maxW="7xl" mx="auto" px={{ base: "4", md: "8" }}>
        <LoadingStatus />
      </Stack>
    );
  }
  if (user.role !== "admin") return <AdminDenied />;
  return (
    <AdminShell current={current}>
      <AdminSectionView current={current} data={demoAdminData(demo.db, now)} now={now} />
    </AdminShell>
  );
}
