import { Badge, Box, SimpleGrid, Table, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { dailyRevenue, kpis, type OrderStatus, revenueByCategory } from "@/entities/order";
import { formatKrw, PRODUCTS, pick } from "@/entities/product";
import { AdminCharts } from "./admin-charts";
import { StatusSelect } from "./status-select";

/** 관리 화면이 받는 데이터(서버 adminData·브라우저 demoAdminData가 같은 모양) */
export interface AdminData {
  orders: ReadonlyArray<{
    id: string;
    userId: string;
    total: number;
    createdAt: Date;
    status: OrderStatus;
    customer: string;
  }>;
  items: ReadonlyArray<{
    category: string;
    salePrice: number;
    quantity: number;
    orderStatus: string;
  }>;
  allItems: ReadonlyArray<{ productSlug: string; quantity: number }>;
}

export function DashboardView({ data, now }: { data: AdminData; now: Date }) {
  const t = useTranslations("admin");
  const locale = useLocale();
  const summary = kpis(data.orders);
  const cards = [
    { label: t("kpi.revenue"), value: formatKrw(summary.revenue, locale) },
    { label: t("kpi.orders"), value: String(summary.orders) },
    { label: t("kpi.average"), value: formatKrw(summary.average, locale) },
    { label: t("kpi.customers"), value: String(summary.customers) },
  ];
  return (
    <>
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
      <AdminCharts
        data={{
          daily: dailyRevenue(data.orders, now, 14),
          byCategory: revenueByCategory(data.items),
        }}
      />
      <OrdersTable orders={data.orders.slice(0, 8)} caption={t("recentOrders")} />
    </>
  );
}

export function OrdersTable({ orders, caption }: { orders: AdminData["orders"]; caption: string }) {
  const t = useTranslations("admin");
  const to = useTranslations("orders");
  const locale = useLocale();
  const date = new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : "en-US", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Seoul",
  });
  return (
    <Table.ScrollArea borderWidth="1px" rounded="lg">
      <Table.Root size="sm">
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

export function ProductsView({ data }: { data: AdminData }) {
  const t = useTranslations("admin.products");
  const tc = useTranslations("categories");
  const locale = useLocale();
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
          {PRODUCTS.map((product) => (
            <Table.Row key={product.slug}>
              <Table.Cell>
                <NextLink
                  href={`/shop/products/${product.slug}`}
                  style={{ textDecoration: "underline" }}
                >
                  {pick(product.name, locale)}
                </NextLink>
              </Table.Cell>
              <Table.Cell>{tc(`${product.category}.name`)}</Table.Cell>
              <Table.Cell textAlign="end">{formatKrw(product.price, locale)}</Table.Cell>
              <Table.Cell textAlign="end">
                {product.discountRate ? <Badge>{product.discountRate}%</Badge> : "-"}
              </Table.Cell>
              <Table.Cell textAlign="end">{product.stock}</Table.Cell>
              <Table.Cell textAlign="end">{sold.get(product.slug) ?? 0}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  );
}

/** 한 관리 화면의 본문(대시보드·주문·상품) */
export function AdminSectionView({
  current,
  data,
  now,
}: {
  current: "dashboard" | "orders" | "products";
  data: AdminData;
  now: Date;
}) {
  const t = useTranslations("admin");
  if (current === "dashboard") return <DashboardView data={data} now={now} />;
  if (current === "orders") return <OrdersTable orders={data.orders} caption={t("nav.orders")} />;
  return <ProductsView data={data} />;
}
