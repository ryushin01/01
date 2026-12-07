/**
 * 관리 화면 세 개(대시보드·주문·상품)의 진입점.
 */
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { adminData } from "@/entities/order/index.server";
import { currentUser } from "@/shared/auth/index.server";
import { isDemo } from "@/shared/config";
import { AdminDenied, type AdminSection, AdminShell } from "./admin-shell";
import { AdminSectionView } from "./admin-views";
import { DemoAdmin } from "./demo-admin";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("title") };
}

/**
 * 관리자만 볼 수 있는 화면의 공통 처리. 서버 모드는 서버 세션·DB를, 정적 데모는 브라우저 데모 세션·DB를 읽는다.
 */
async function AdminPage({ current }: { current: AdminSection }) {
  // 데모: 세션이 브라우저에만 있어 서버가 권한을 알 수 없다. 클라이언트 컴포넌트(DemoAdmin)가 맡는다.
  if (isDemo) return <DemoAdmin current={current} />;
  const user = await currentUser();
  // 서버 모드: 로그인하지 않았으면 로그인 화면으로(redirect는 예외를 던져 여기서 함수가 끝난다), 관리자가 아니면 거절 화면.
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") return <AdminDenied />;
  // "지금"을 한 번만 정해 조회와 집계가 같은 시각을 기준으로 삼게 한다.
  const now = new Date();
  return (
    <AdminShell current={current}>
      <AdminSectionView current={current} data={await adminData(now)} now={now} />
    </AdminShell>
  );
}

// 세 화면은 current 값만 다르다.
export function AdminDashboardPage() {
  return <AdminPage current="dashboard" />;
}

export function AdminOrdersPage() {
  return <AdminPage current="orders" />;
}

export function AdminProductsPage() {
  return <AdminPage current="products" />;
}
