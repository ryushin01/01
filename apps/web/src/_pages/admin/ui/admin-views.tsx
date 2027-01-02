/**
 * 관리 화면의 본문 셋: 대시보드, 주문 표, 상품 표. 데이터는 props로 받는다.
 * 서버 모드(서버 DB)와 정적 데모(브라우저 데모 DB)가 같은 컴포넌트를 쓰려고 "데이터를 읽는 일"과 "그리는 일"을 나눴다.
 */
import { Box, HStack, SimpleGrid, Stack, Table, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import {
  couponUsage,
  dailyRevenue,
  kpis,
  type OrderStatus,
  revenueByCategory,
} from "@/entities/order";
import { formatKrw, parseCategory } from "@/entities/product";
import type { IntroRegion } from "@/shared/config";
import { HudFrame } from "@/shared/ui";
import type { Period } from "../model/period";
import { AdminCharts } from "./admin-charts";
import { ADMIN_PATHS, type AdminSection } from "./admin-shell";
import { CsvDownload } from "./csv-download";
import { LINK, OPAQUE, Panel } from "./panel";
import { PeriodNav } from "./period-nav";
import { HeroPlanet } from "./planet-scenes";
import { ProductsView } from "./products-view";
import { RegionView } from "./region-view";
import { StatusSelect } from "./status-select";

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
 * 대시보드: 행성 01 앞의 요약 넷, 차트 둘, 쿠폰, 최근 주문 8건
 */
export function DashboardView({
  data,
  now,
  days,
  periods,
}: {
  data: AdminData;
  now: Date;
  days: Period;
  // 집계 기간 고르기(요약 판 안에 놓는다)
  periods: ReactNode;
}) {
  const t = useTranslations("admin");
  const tc = useTranslations("categories");
  const locale = useLocale();
  // 집계는 순수 함수(entities/order)가 한다. 여기서는 화면에 맞는 글자로만 바꾼다.
  const summary = kpis(data.orders);
  const byCategory = revenueByCategory(data.items);
  const cards = [
    { label: t("kpi.revenue", { days }), value: formatKrw(summary.revenue, locale) },
    { label: t("kpi.orders", { days }), value: String(summary.orders) },
    { label: t("kpi.average"), value: formatKrw(summary.average, locale) },
    { label: t("kpi.customers"), value: String(summary.customers) },
  ];
  // 행성을 도는 위성 셋의 이름표: 많이 팔린 카테고리 셋
  const moons = byCategory
    .toSorted((one, other) => other.amount - one.amount)
    .slice(0, 3)
    .map(({ category, amount }) => {
      const known = parseCategory(category);
      return {
        title: known ? tc(`${known}.name`) : category,
        detail: formatKrw(amount, locale),
      };
    });
  return (
    <>
      <Box
        position="relative"
        minH={{ base: "auto", lg: "30rem" }}
        display="flex"
        alignItems="center"
      >
        {/* 행성 자리. 좁은 화면에서는 판 뒤에 흐리게 깔린다. */}
        <Box
          position="absolute"
          inset="0"
          left={{ base: "0", lg: "44%" }}
          opacity={{ base: 0.35, lg: 1 }}
        >
          <HeroPlanet labels={moons} />
        </Box>
        <HudFrame position="relative" w="full" maxW="xl" color="fg" bg="rgba(7,6,6,0.72)">
          <Stack gap="6">
            <HStack gap="2.5" color="accent.fg" fontWeight="700">
              <Box w="2" h="2" rounded="full" bg="accent.solid" aria-hidden="true" />
              <Text>{t("live")}</Text>
            </HStack>
            {periods}
            {/* <dl>(설명 목록): "이름(dt) - 값(dd)" 짝을 뜻하는 HTML. 스크린 리더가 짝으로 읽어 준다. */}
            <SimpleGrid as="dl" columns={2} borderTopWidth="1px" borderColor="border">
              {cards.map((card, index) => (
                <Box
                  key={card.label}
                  py="5"
                  pl={index % 2 === 1 ? "5" : "0"}
                  borderLeftWidth={index % 2 === 1 ? "1px" : "0"}
                  borderBottomWidth="1px"
                  borderColor="border"
                >
                  <Text as="dt" fontSize="sm" color="fg.muted">
                    {card.label}
                  </Text>
                  <Text
                    as="dd"
                    fontSize={{ base: "xl", md: "3xl" }}
                    fontWeight="500"
                    lineHeight="1.3"
                    fontVariantNumeric="tabular-nums"
                  >
                    {card.value}
                  </Text>
                </Box>
              ))}
            </SimpleGrid>
          </Stack>
        </HudFrame>
      </Box>
      {/* 차트는 브라우저에서만 그릴 수 있어 클라이언트 컴포넌트다. 계산한 숫자만 넘긴다. */}
      <AdminCharts days={days} data={{ daily: dailyRevenue(data.orders, now, days), byCategory }} />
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
    <Panel>
      <Table.Root css={OPAQUE}>
        <Table.Caption
          captionSide="top"
          textAlign="start"
          fontWeight="600"
          fontSize="lg"
          color="fg"
          pb="3"
        >
          {t("couponUsage.title")}
        </Table.Caption>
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
    </Panel>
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
    <Panel>
      <Table.ScrollArea position="relative">
        <Table.Root size="sm" css={OPAQUE}>
          {/* <caption>: 표의 제목. 스크린 리더가 표에 들어갈 때 먼저 읽어 준다. */}
          <Table.Caption
            captionSide="top"
            textAlign="start"
            fontWeight="600"
            fontSize="lg"
            color="fg"
            pb="3"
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
                  <NextLink href={`/orders/${order.id}`} style={LINK}>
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
    </Panel>
  );
}

/**
 * 구역 이름에 맞는 본문을 고른다.
 */
export function AdminSectionView({
  current,
  data,
  now,
  region,
  days = 30,
  stock = {},
}: {
  current: AdminSection;
  data: AdminData;
  now: Date;
  // 지금 인트로가 내려가는 지역(지역 화면에서만 쓴다)
  region: IntroRegion;
  // 대시보드·주문 목록의 집계 기간(일). 상품 판매량은 전체 기간이라 쓰지 않는다.
  days?: Period;
  // 관리자가 고친 상품 재고(상품 화면에서만 쓴다)
  stock?: Readonly<Record<string, number>>;
}) {
  const t = useTranslations("admin");
  if (current === "products") return <ProductsView items={data.allItems} stock={stock} />;
  if (current === "region") return <RegionView region={region} />;
  const periods = <PeriodNav path={ADMIN_PATHS[current]} days={days} />;
  if (current === "dashboard")
    return <DashboardView data={data} now={now} days={days} periods={periods} />;
  return (
    <>
      <HStack justify="space-between" gap="4" wrap="wrap">
        {periods}
        {/* 지금 고른 기간의 주문을 CSV로 */}
        <CsvDownload orders={data.orders} days={days} />
      </HStack>
      <OrdersTable orders={data.orders} caption={t("nav.orders")} />
    </>
  );
}
