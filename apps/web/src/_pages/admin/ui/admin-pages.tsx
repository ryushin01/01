import { Badge, Box, SimpleGrid, Table, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { dailyRevenue, kpis, revenueByCategory } from "@/entities/order";
import { adminData } from "@/entities/order/index.server";
import { formatKrw, PRODUCTS, pick } from "@/entities/product";
import { AdminCharts } from "./admin-charts";
import { AdminShell } from "./admin-shell";
import { StatusSelect } from "./status-select";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admin");
  return { title: t("title") };
}

export async function AdminDashboardPage() {
  const t = await getTranslations("admin");
  const locale = await getLocale();
  const now = new Date();
  const data = await adminData(now);
  const summary = kpis(data.orders);
  const cards = [
    { label: t("kpi.revenue"), value: formatKrw(summary.revenue, locale) },
    { label: t("kpi.orders"), value: String(summary.orders) },
    { label: t("kpi.average"), value: formatKrw(summary.average, locale) },
    { label: t("kpi.customers"), value: String(summary.customers) },
  ];
  return (
    <AdminShell current="dashboard">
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
      <OrdersTable orders={data.orders.slice(0, 8)} locale={locale} caption={t("recentOrders")} />
    </AdminShell>
  );
}

export async function AdminOrdersPage() {
  const locale = await getLocale();
  const data = await adminData();
  const t = await getTranslations("admin");
  return (
    <AdminShell current="orders">
      <OrdersTable orders={data.orders} locale={locale} caption={t("nav.orders")} />
    </AdminShell>
  );
}

async function OrdersTable({
  orders,
  locale,
  caption,
}: {
  orders: Awaited<ReturnType<typeof adminData>>["orders"];
  locale: "ko" | "en";
  caption: string;
}) {
  const t = await getTranslations("admin");
  const to = await getTranslations("orders");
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

export async function AdminProductsPage() {
  const t = await getTranslations("admin.products");
  const tc = await getTranslations("categories");
  const locale = await getLocale();
  const data = await adminData();
  const sold = new Map<string, number>();
  for (const item of data.allItems)
    sold.set(item.productSlug, (sold.get(item.productSlug) ?? 0) + item.quantity);
  return (
    <AdminShell current="products">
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
    </AdminShell>
  );
}
