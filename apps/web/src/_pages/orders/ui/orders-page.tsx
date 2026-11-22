import { Badge, Heading, Link, Stack, Table, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { listOrdersOf } from "@/entities/order/index.server";
import { formatKrw } from "@/entities/product";
import { currentUser } from "@/shared/auth/index.server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("orders");
  return { title: t("title") };
}

export async function OrdersPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/orders");
  const t = await getTranslations("orders");
  const locale = await getLocale();
  const orders = await listOrdersOf(user.id);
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
