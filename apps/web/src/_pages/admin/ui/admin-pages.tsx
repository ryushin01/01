/**
 * 관리 화면 네 개(대시보드·주문·상품·인트로 지역)의 진입점.
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { adminData } from "@/entities/order/index.server";
import { stockOverrides } from "@/entities/product/index.server";
import { currentUser } from "@/shared/auth/index.server";
import { introRegion, isDemo } from "@/shared/config";
import { INTRO_REGION_KEY, readSetting } from "@/shared/db";
import { parsePeriod } from "../model/period";
import { AdminDenied, type AdminSection, AdminShell } from "./admin-shell";
import { AdminSectionView } from "./admin-views";
import { DemoAdmin } from "./demo-admin";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("title") };
}

// 라우트가 넘겨주는 주소의 물음표 뒷부분(`?days=` 집계 기간)
interface Props {
  searchParams: Promise<{ days?: string }>;
}

/**
 * 관리자만 볼 수 있는 화면의 공통 처리. 서버 모드는 서버 세션·DB를, 정적 데모는 브라우저 데모 세션·DB를 읽는다.
 */
async function AdminPage({ current, searchParams }: Props & { current: AdminSection }) {
  // 데모: 세션이 브라우저에만 있어 서버가 권한을 알 수 없다. 클라이언트 컴포넌트(DemoAdmin)가 맡는다.
  // DemoAdmin은 주소의 ?days=를 브라우저에서 읽으므로(useSearchParams) Suspense로 감싼다(정적 내보내기 빌드 규칙).
  if (isDemo)
    return (
      <Suspense fallback={null}>
        <DemoAdmin current={current} />
      </Suspense>
    );
  const user = await currentUser();
  // 서버 모드: 로그인하지 않았으면 로그인 화면으로(redirect는 예외를 던져 여기서 함수가 끝난다), 관리자가 아니면 거절 화면.
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") return <AdminDenied />;
  // "지금"을 한 번만 정해 조회와 집계가 같은 시각을 기준으로 삼게 한다.
  const now = new Date();
  const days = parsePeriod((await searchParams).days);
  return (
    <AdminShell current={current}>
      <AdminSectionView
        current={current}
        data={await adminData(now, days)}
        now={now}
        days={days}
        stock={current === "products" ? await stockOverrides() : {}}
        region={introRegion(current === "region" ? await readSetting(INTRO_REGION_KEY) : null)}
      />
    </AdminShell>
  );
}

// 네 화면은 current 값만 다르다.
export function AdminDashboardPage({ searchParams }: Props) {
  return <AdminPage current="dashboard" searchParams={searchParams} />;
}

export function AdminOrdersPage({ searchParams }: Props) {
  return <AdminPage current="orders" searchParams={searchParams} />;
}

export function AdminProductsPage({ searchParams }: Props) {
  return <AdminPage current="products" searchParams={searchParams} />;
}

export function AdminRegionPage({ searchParams }: Props) {
  return <AdminPage current="region" searchParams={searchParams} />;
}
