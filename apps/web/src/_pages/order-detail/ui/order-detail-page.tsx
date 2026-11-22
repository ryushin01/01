import { Badge, Box, Heading, HStack, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { getOrderOf } from "@/entities/order/index.server";
import { findProduct, formatKrw, pick } from "@/entities/product";
import { currentUser } from "@/shared/auth/index.server";

interface Props {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ paid?: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("orders");
  return { title: t("detail") };
}

export async function OrderDetailPage({ params, searchParams }: Props) {
  const { id } = await params;
  const user = await currentUser();
  if (!user) redirect(`/login?next=/orders/${encodeURIComponent(id)}`);
  const order = await getOrderOf(user.id, id, user.role === "admin");
  if (!order) notFound();
  const paid = (await searchParams).paid === "1";
  const t = await getTranslations("orders");
  const tm = await getTranslations("checkout.methods");
  const tcart = await getTranslations("cart");
  const locale = await getLocale();
  return (
    <Stack maxW="3xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      {paid ? (
        <Box
          role="status"
          borderWidth="1px"
          borderColor="success"
          color="success"
          rounded="md"
          p="4"
          fontWeight="700"
        >
          {t("paidNotice", { id: order.id })}
        </Box>
      ) : null}
      <HStack justify="space-between" wrap="wrap">
        <Heading as="h1" size="2xl" fontWeight="600">
          {t("detail")}
        </Heading>
        <Badge size="lg">{t(`status.${order.status}`)}</Badge>
      </HStack>
      <Text color="fg.muted">
        {t("number")} {order.id}
      </Text>
      <Stack as="ul" listStyleType="none" gap="2">
        {order.items.map((item) => {
          const product = findProduct(item.productSlug);
          return (
            <HStack as="li" key={item.id} justify="space-between" borderBottomWidth="1px" py="2">
              <Text>
                {product ? pick(product.name, locale) : item.name} × {item.quantity}
              </Text>
              <Text>{formatKrw(item.salePrice * item.quantity, locale)}</Text>
            </HStack>
          );
        })}
      </Stack>
      <Box as="dl" display="grid" gridTemplateColumns="1fr auto" rowGap="2">
        <dt>{tcart("subtotal")}</dt>
        <Text as="dd" textAlign="end">
          {formatKrw(order.subtotal, locale)}
        </Text>
        <dt>{tcart("discount")}</dt>
        <Text as="dd" textAlign="end">
          −{formatKrw(order.discount, locale)}
        </Text>
        <dt>{tcart("shipping")}</dt>
        <Text as="dd" textAlign="end">
          {order.shippingFee === 0 ? tcart("free") : formatKrw(order.shippingFee, locale)}
        </Text>
        <Text as="dt" fontWeight="800">
          {t("total")}
        </Text>
        <Text as="dd" textAlign="end" fontWeight="800">
          {formatKrw(order.total, locale)}
        </Text>
      </Box>
      {order.payment ? (
        <Text>
          {t("payment")}:{" "}
          {t("paymentInfo", {
            method: tm(order.payment.method),
            last4: order.payment.cardLast4 ?? "-",
          })}
        </Text>
      ) : null}
      <Text>
        {t("shippingTo")}: {order.recipient} · {order.postcode} {order.address}
      </Text>
    </Stack>
  );
}
