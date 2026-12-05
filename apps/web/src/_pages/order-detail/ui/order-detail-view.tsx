import { Badge, Box, Heading, HStack, Stack, Text } from "@chakra-ui/react";
import { useLocale, useTranslations } from "next-intl";
import type { OrderStatus, PaymentMethod } from "@/entities/order";
import { findProduct, formatKrw, pick } from "@/entities/product";

export interface OrderDetail {
  id: string;
  status: OrderStatus;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  recipient: string;
  postcode: string;
  address: string;
  items: ReadonlyArray<{
    id: number;
    productSlug: string;
    name: string;
    salePrice: number;
    quantity: number;
  }>;
  payment: { method: PaymentMethod; cardLast4: string | null } | null;
}

/** 주문 상세(서버 모드·정적 데모가 함께 쓴다). paid면 결제 완료 안내를 먼저 보인다. */
export function OrderDetailView({ order, paid }: { order: OrderDetail; paid: boolean }) {
  const t = useTranslations("orders");
  const tm = useTranslations("checkout.methods");
  const tcart = useTranslations("cart");
  const locale = useLocale();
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
