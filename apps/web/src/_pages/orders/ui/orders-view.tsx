import { Badge, Heading, Link, Stack, Table, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { OrderStatus } from "@/entities/order";
import { formatKrw } from "@/entities/product";

export interface OrderRow {
  id: string;
  createdAt: Date;
  itemCount: number;
  total: number;
  status: OrderStatus;
}

/** 주문 목록 표(서버 모드·정적 데모가 함께 쓴다) */
export function OrdersView({ orders }: { orders: readonly OrderRow[] }) {
  const t = useTranslations("orders");
  const locale = useLocale();
  const date = new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : "en-US", {
    dateStyle: "medium",
    timeZone: "Asia/Seoul",
  });
  return (
    <Stack maxW="5xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      <Heading as="h1" size="3xl" fontWeight="600">
        {t("title")}
      </Heading>
      {orders.length === 0 ? (
        <Text>{t("empty")}</Text>
      ) : (
        <Table.ScrollArea borderWidth="1px" rounded="lg">
          <Table.Root size="md">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>{t("number")}</Table.ColumnHeader>
                <Table.ColumnHeader>{t("date")}</Table.ColumnHeader>
                <Table.ColumnHeader>{t("itemsHeader")}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t("total")}</Table.ColumnHeader>
                <Table.ColumnHeader>{t("statusHeader")}</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {orders.map((order) => (
                <Table.Row key={order.id}>
                  <Table.Cell>
                    <Link asChild color="accent.fg" textDecoration="underline">
                      <NextLink href={`/orders/${order.id}`}>{order.id}</NextLink>
                    </Link>
                  </Table.Cell>
                  <Table.Cell>{date.format(order.createdAt)}</Table.Cell>
                  <Table.Cell>{t("items", { count: order.itemCount })}</Table.Cell>
                  <Table.Cell textAlign="end">{formatKrw(order.total, locale)}</Table.Cell>
                  <Table.Cell>
                    <Badge>{t(`status.${order.status}`)}</Badge>
                  </Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      )}
    </Stack>
  );
}
