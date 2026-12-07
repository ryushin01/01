/**
 * 주문 목록 표. 데이터는 props로 받아 서버 모드와 정적 데모가 함께 쓴다.
 */
import { Badge, Heading, Link, Stack, Table, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { OrderStatus } from "@/entities/order";
import { formatKrw } from "@/entities/product";

// 표의 한 줄
export interface OrderRow {
  id: string;
  createdAt: Date;
  itemCount: number;
  total: number;
  status: OrderStatus;
}

export function OrdersView({ orders }: { orders: readonly OrderRow[] }) {
  const t = useTranslations("orders");
  const locale = useLocale();
  // 날짜 표기(서울 기준, 화면 언어에 맞춰)
  const date = new Intl.DateTimeFormat(locale === "ko" ? "ko-KR" : "en-US", {
    dateStyle: "medium",
    timeZone: "Asia/Seoul",
  });
  return (
    <Stack maxW="5xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      <Heading as="h1" size="3xl" fontWeight="600">
        {t("title")}
      </Heading>
      {/* 주문이 없으면 표 대신 안내 */}
      {orders.length === 0 ? (
        <Text>{t("empty")}</Text>
      ) : (
        // ScrollArea: 좁은 화면에서 표가 넘치면 표만 가로로 스크롤된다(페이지 전체가 밀리지 않게).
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
