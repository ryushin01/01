/**
 * 주문 상세 화면의 "그리는 부분". 데이터는 props로 받아 서버 모드와 정적 데모가 함께 쓴다.
 */
import { Badge, Box, Heading, HStack, Link, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { OrderStatus, PaymentMethod } from "@/entities/order";
import { findProduct, formatKrw, pick } from "@/entities/product";
import { OrderActions } from "./order-actions";
import { ReorderButton } from "./reorder-button";

/**
 * 이 화면이 필요로 하는 주문의 모양. 서버 DB 행과 데모 DB 행 모두 이 모양을 채운다(구조가 맞으면 통과하는 것이 TypeScript의 방식이다).
 */
export interface OrderDetail {
  id: string;
  status: OrderStatus;
  subtotal: number;
  discount: number;
  // 쓴 쿠폰(없거나 옛 데이터면 비어 있음). discount에는 쿠폰 할인도 들어 있다.
  couponCode?: string | null;
  couponDiscount?: number;
  // 쓴 적립금과 이 주문으로 쌓인 적립금(옛 데이터면 비어 있음). total은 적립금을 뺀 결제 금액이다.
  pointsUsed?: number;
  pointsEarned?: number;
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

/**
 * paid면 "결제가 완료됐습니다" 안내를 맨 위에 보인다(결제 직후 `?paid=1`로 들어온 경우).
 */
export function OrderDetailView({ order, paid }: { order: OrderDetail; paid: boolean }) {
  const t = useTranslations("orders");
  const tm = useTranslations("checkout.methods");
  const tcart = useTranslations("cart");
  const tco = useTranslations("checkout");
  const locale = useLocale();
  return (
    <Stack maxW="3xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      {/* 결제 완료 안내 */}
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
      {/* 품목. 이름은 지금 상품 목록에 있으면 화면 언어로, 없으면(지워진 상품) 주문 당시 이름을 쓴다. */}
      <Stack as="ul" listStyleType="none" gap="2">
        {order.items.map((item) => {
          const product = findProduct(item.productSlug);
          return (
            <HStack as="li" key={item.id} justify="space-between" borderBottomWidth="1px" py="2">
              <Text>
                {/* 지금도 파는 상품이면 이름이 상품 상세로 가는 링크다(지워진 상품은 글자만). */}
                {product ? (
                  <Link asChild textDecoration="underline">
                    <NextLink href={`/shop/products/${product.slug}`}>
                      {pick(product.name, locale)}
                    </NextLink>
                  </Link>
                ) : (
                  item.name
                )}{" "}
                × {item.quantity}
              </Text>
              <Text>{formatKrw(item.salePrice * item.quantity, locale)}</Text>
            </HStack>
          );
        })}
      </Stack>
      {/* 금액 요약(<dl>) */}
      <Box as="dl" display="grid" gridTemplateColumns="1fr auto" rowGap="2">
        <dt>{tcart("subtotal")}</dt>
        <Text as="dd" textAlign="end">
          {formatKrw(order.subtotal, locale)}
        </Text>
        <dt>{tcart("discount")}</dt>
        <Text as="dd" textAlign="end">
          −{formatKrw(order.discount - (order.couponDiscount ?? 0), locale)}
        </Text>
        {order.couponCode ? (
          <>
            <dt>{tco("couponDiscount", { code: order.couponCode })}</dt>
            <Text as="dd" textAlign="end">
              −{formatKrw(order.couponDiscount ?? 0, locale)}
            </Text>
          </>
        ) : null}
        <dt>{tcart("shipping")}</dt>
        <Text as="dd" textAlign="end">
          {order.shippingFee === 0 ? tcart("free") : formatKrw(order.shippingFee, locale)}
        </Text>
        {order.pointsUsed ? (
          <>
            <dt>{tco("points.used")}</dt>
            <Text as="dd" textAlign="end">
              −{formatKrw(order.pointsUsed, locale)}
            </Text>
          </>
        ) : null}
        <Text as="dt" fontWeight="800">
          {t("total")}
        </Text>
        <Text as="dd" textAlign="end" fontWeight="800">
          {formatKrw(order.total, locale)}
        </Text>
        {order.pointsEarned ? (
          <>
            <dt>{tco("points.earn")}</dt>
            <Text as="dd" textAlign="end">
              {formatKrw(order.pointsEarned, locale)}
            </Text>
          </>
        ) : null}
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
      {/* 지금 상태에서 손님이 할 수 있는 변경(취소·교환 반품 신청) */}
      <OrderActions orderId={order.id} status={order.status} />
      {/* 이 주문의 품목을 장바구니에 다시 담기 */}
      <ReorderButton items={order.items} />
    </Stack>
  );
}
