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

/** 관리자만: 서버 모드는 서버 세션·DB를, 정적 데모는 브라우저 데모 세션·DB를 읽는다. */
async function AdminPage({ current }: { current: AdminSection }) {
  if (isDemo) return <DemoAdmin current={current} />;
  const user = await currentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "admin") return <AdminDenied />;
  const now = new Date();
  return (
    <AdminShell current={current}>
      <AdminSectionView current={current} data={await adminData(now)} now={now} />
    </AdminShell>
  );
}

export function AdminDashboardPage() {
  return <AdminPage current="dashboard" />;
}

export function AdminOrdersPage() {
  return <AdminPage current="orders" />;
}

export function AdminProductsPage() {
  return <AdminPage current="products" />;
}
