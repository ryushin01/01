"use client";

import { Stack } from "@chakra-ui/react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { demoAdminData } from "@/entities/order";
import { useRequiredUser } from "@/shared/auth";
import { introRegion } from "@/shared/config";
import { useDemoDb } from "@/shared/demo";
import { LoadingStatus } from "@/shared/ui";
import { parsePeriod } from "../model/period";
import { ADMIN_PATHS, AdminDenied, type AdminSection, AdminShell } from "./admin-shell";
import { AdminSectionView } from "./admin-views";

/**
 * 정적 데모의 관리 화면. 브라우저 데모 세션이 관리자일 때 브라우저 데모 DB로 그린다.
 * 서버 버전(admin-pages의 AdminPage)과 같은 순서다: 로그인 확인 → 권한 확인 → 데이터 → 같은 화면 컴포넌트.
 */
export function DemoAdmin({ current }: { current: AdminSection }) {
  // 로그인하지 않았으면 로그인 화면으로 보낸다(돌아올 주소 포함).
  const { ready, user } = useRequiredUser(ADMIN_PATHS[current]);
  const demo = useDemoDb();
  // "지금"을 처음 한 번만 정한다. 렌더마다 new Date()를 부르면 값이 달라져 차트가 계속 다시 계산된다.
  const [now] = useState(() => new Date());
  // 주소의 ?days=(집계 기간). 서버 모드에서는 서버가 읽는 값이다.
  const days = parsePeriod(useSearchParams().get("days"));
  // 세션을 읽는 동안(마운트 직후)에는 로딩 안내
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
      <AdminSectionView
        current={current}
        data={demoAdminData(demo.db, now, days)}
        now={now}
        days={days}
        stock={demo.db.stock}
        region={introRegion(demo.db.region)}
      />
    </AdminShell>
  );
}
