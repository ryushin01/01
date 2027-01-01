/**
 * 관리 화면의 본문 셋: 대시보드, 주문 표, 상품 표. 데이터는 props로 받는다.
 * 서버 모드(서버 DB)와 정적 데모(브라우저 데모 DB)가 같은 컴포넌트를 쓰려고 "데이터를 읽는 일"과 "그리는 일"을 나눴다.
 */
import { Badge, Box, SimpleGrid, Table, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  couponUsage,
  dailyRevenue,
  kpis,
  type OrderStatus,
  revenueByCategory,
} from "@/entities/order";
import { formatKrw, pick, stockOf, useCatalog } from "@/entities/product";
import type { Period } from "../model/period";
import { AdminCharts } from "./admin-charts";
import { ADMIN_PATHS } from "./admin-shell";
import { CsvDownload } from "./csv-download";
import { PeriodNav } from "./period-nav";
import { ProductEditor } from "./product-editor";
import { StatusSelect } from "./status-select";
import { StockEditor } from "./stock-editor";

// 관리 화면이 받는 데이터. 서버의 adminData와 브라우저의 demoAdminData가 같은 모양을 준다.
// ReadonlyArray: 이 컴포넌트가 배열을 바꾸지 않는다는 표시(데모 DB의 읽기 전용 사본도 그대로 넘길 수 있다).
export interface AdminData {
  orders: ReadonlyArray<{
    id: string;
    userId: string;
    total: number;
    createdAt: Date;
    status: OrderStatus;
    customer: string;
    couponCode?: string | null;
    couponDiscount?: number;
  }>;
  items: ReadonlyArray<{
    category: string;
    salePrice: number;
    quantity: number;
    orderStatus: string;
  }>;
  allItems: ReadonlyArray<{ productSlug: string; quantity: number }>;
}

/**
 * 대시보드: 요약 카드 넷, 차트 둘, 최근 주문 8건
 */
export function DashboardView({ data, now, days }: { data: AdminData; now: Date; days: Period }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  // 집계는 순수 함수(entities/order)가 한다. 여기서는 화면에 맞는 글자로만 바꾼다.
  const summary = kpis(data.orders);
  const cards = [
    { label: t("kpi.revenue", { days }), value: formatKrw(summary.revenue, locale) },
    { label: t("kpi.orders", { days }), value: String(summary.orders) },
    { label: t("kpi.average"), value: formatKrw(summary.average, locale) },
    { label: t("kpi.customers"), value: String(summary.customers) },
  ];
  return (
    <>
      {/* <dl>(설명 목록): "이름(dt) - 값(dd)" 짝을 뜻하는 HTML. 스크린 리더가 짝으로 읽어 준다. */}
      <SimpleGrid as="dl" columns={{ base: 2, md: 4 }} gap="4">
        {cards.map((card) => (
          <Box
            key={card.label}
            borderWidth="1px"
            borderColor="border"
            rounded="xl"
            p="5"
            bg="bg.panel"
          >
            <Text as="dt" fontSize="sm" color="fg.muted">
              {card.label}
            </Text>
            <Text as="dd" fontSize="2xl" fontWeight="800">
              {card.value}
            </Text>
          </Box>
        ))}
      </SimpleGrid>
      {/* 차트는 브라우저에서만 그릴 수 있어 클라이언트 컴포넌트다. 계산한 숫자만 넘긴다. */}
      <AdminCharts
        days={days}
        data={{
          daily: dailyRevenue(data.orders, now, days),
          byCategory: revenueByCategory(data.items),
        }}
      />
      <CouponUsage orders={data.orders} />
      <OrdersTable orders={data.orders.slice(0, 8)} caption={t("recentOrders")} />
    </>
  );
}

/**
 * 쿠폰별 사용 횟수·할인 합계 표. 쓴 쿠폰이 없으면 그리지 않는다.
 */
function CouponUsage({ orders }: { orders: AdminData["orders"] }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const rows = couponUsage(orders);
  if (rows.length === 0) return null;
  return (
    <Table.Root>
      <Table.Caption>{t("couponUsage.title")}</Table.Caption>
      <Table.Header>
        <Table.Row>
          <Table.ColumnHeader scope="col">{t("couponUsage.code")}</Table.ColumnHeader>
          <Table.ColumnHeader scope="col" textAlign="end">
            {t("couponUsage.count")}
          </Table.ColumnHeader>
          <Table.ColumnHeader scope="col" textAlign="end">
            {t("couponUsage.discount")}
          </Table.ColumnHeader>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {rows.map((row) => (
          <Table.Row key={row.code}>
            <Table.Cell>{row.code}</Table.Cell>
            <Table.Cell textAlign="end">{row.count}</Table.Cell>
            <Table.Cell textAlign="end">{formatKrw(row.discount, locale)}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
}

/**
 * 주문 표. 주문 번호는 상세로 가는 링크, 상태 칸은 바꿀 수 있는 선택 상자다.
 */
export function OrdersTable({ orders, caption }: { orders: AdminData["orders"]; caption: string }) {
  const t = useTranslations("admin");
  const to = useTranslations("orders");
  const locale = useLocale();
  // 날짜·시각 표기(서울 기준, 화면 언어에 맞춰)
  const date = new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : "en-US", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Seoul",
  });
  return (
    <Table.ScrollArea borderWidth="1px" rounded="lg">
      <Table.Root size="sm">
        {/* <caption>: 표의 제목. 스크린 리더가 표에 들어갈 때 먼저 읽어 준다. */}
        <Table.Caption
          captionSide="top"
          textAlign="start"
          fontWeight="700"
          fontSize="md"
          py="3"
          px="3"
        >
          {caption}
        </Table.Caption>
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>{to("number")}</Table.ColumnHeader>
            <Table.ColumnHeader>{to("date")}</Table.ColumnHeader>
            <Table.ColumnHeader>{t("customer")}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{to("total")}</Table.ColumnHeader>
            <Table.ColumnHeader>{t("status")}</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {orders.map((order) => (
            <Table.Row key={order.id}>
              <Table.Cell>
                <NextLink href={`/orders/${order.id}`} style={{ textDecoration: "underline" }}>
                  {order.id}
                </NextLink>
              </Table.Cell>
              <Table.Cell>{date.format(order.createdAt)}</Table.Cell>
              <Table.Cell>{order.customer}</Table.Cell>
              <Table.Cell textAlign="end">{formatKrw(order.total, locale)}</Table.Cell>
              <Table.Cell>
                <StatusSelect orderId={order.id} status={order.status} />
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  );
}

/**
 * 상품 표: 상품마다 가격·할인·재고와 지금까지 팔린 수량
 */
export function ProductsView({
  data,
  stock,
}: {
  data: AdminData;
  stock: Readonly<Record<string, number>>;
}) {
  const t = useTranslations("admin.products");
  const tc = useTranslations("categories");
  const locale = useLocale();
  // 관리자가 고친 이름·정가를 얹은 목록(고친 적 없으면 코드의 값)
  const catalog = useCatalog();
  // 상품 slug → 팔린 수량. 품목을 한 번 훑으며 더해 둔다.
  const sold = new Map<string, number>();
  for (const item of data.allItems)
    sold.set(item.productSlug, (sold.get(item.productSlug) ?? 0) + item.quantity);
  return (
    <Table.ScrollArea borderWidth="1px" rounded="lg">
      <Table.Root size="sm">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeader>{t("name")}</Table.ColumnHeader>
            <Table.ColumnHeader>{t("category")}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t("price")}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t("discount")}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t("stock")}</Table.ColumnHeader>
            <Table.ColumnHeader textAlign="end">{t("sold")}</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {catalog.map((product) => (
            <Table.Row key={product.slug}>
              <Table.Cell>
                <NextLink
                  href={`/shop/products/${product.slug}`}
                  style={{ textDecoration: "underline" }}
                >
                  {pick(product.name, locale)}
                </NextLink>
                {/* 이름·정가 고치기. 저장하면 상품 목록과 상세에 바로 보인다. */}
                <ProductEditor slug={product.slug} name={product.name.ko} price={product.price} />
              </Table.Cell>
              <Table.Cell>{tc(`${product.category}.name`)}</Table.Cell>
              <Table.Cell textAlign="end">{formatKrw(product.price, locale)}</Table.Cell>
              <Table.Cell textAlign="end">
                {product.discountRate ? <Badge>{product.discountRate}%</Badge> : "-"}
              </Table.Cell>
              <Table.Cell textAlign="end">
                {/* 관리자가 고친 재고(없으면 코드의 재고)를 보여 주고 바로 고칠 수 있게 한다. */}
                <StockEditor
                  slug={product.slug}
                  name={pick(product.name, locale)}
                  stock={stockOf(product, stock)}
                />
              </Table.Cell>
              <Table.Cell textAlign="end">{sold.get(product.slug) ?? 0}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  );
}

/**
 * 구역 이름에 맞는 본문을 고른다.
 */
export function AdminSectionView({
  current,
  data,
  now,
  days = 30,
  stock = {},
}: {
  current: "dashboard" | "orders" | "products";
  data: AdminData;
  now: Date;
  // 대시보드·주문 목록의 집계 기간(일). 상품 판매량은 전체 기간이라 쓰지 않는다.
  days?: Period;
  // 관리자가 고친 상품 재고(상품 화면에서만 쓴다)
  stock?: Readonly<Record<string, number>>;
}) {
  const t = useTranslations("admin");
  if (current === "products") return <ProductsView data={data} stock={stock} />;
  return (
    <>
      <PeriodNav path={ADMIN_PATHS[current]} days={days} />
      {current === "dashboard" ? (
        <DashboardView data={data} now={now} days={days} />
      ) : (
        <>
          {/* 지금 고른 기간의 주문을 CSV로 */}
          <CsvDownload orders={data.orders} days={days} />
          <OrdersTable orders={data.orders} caption={t("nav.orders")} />
        </>
      )}
    </>
  );
}
