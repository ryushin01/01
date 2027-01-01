"use client";

import {
  Box,
  Button,
  Flex,
  Grid,
  Heading,
  HStack,
  IconButton,
  Link,
  Stack,
  Text,
} from "@chakra-ui/react";
import Image from "next/image";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { LuMinus, LuPlus, LuX } from "react-icons/lu";
import { cartActions, cartTotals, useCart } from "@/entities/cart";
import {
  findProduct,
  formatKrw,
  pick,
  productImagePath,
  salePrice,
  useCatalog,
} from "@/entities/product";

/**
 * 장바구니 내용: 왼쪽에 담은 상품 목록(수량 조절·삭제), 오른쪽에 금액 요약과 주문하기 버튼.
 */
export function CartView() {
  const t = useTranslations("cart");
  const tc = useTranslations("common");
  const locale = useLocale();
  // useCart: 장바구니 줄 목록(서버 렌더와 마운트 전에는 빈 목록). 금액은 상품 목록에서 다시 계산한다.
  const lines = useCart();
  const catalog = useCatalog();
  const totals = cartTotals(lines, catalog);
  // 빈 장바구니 안내. role="status"라 "마지막 상품을 지웠을 때"도 스크린 리더가 알려 준다.
  if (totals.count === 0) {
    return (
      <Stack gap="4" align="start">
        <Text role="status">{t("empty")}</Text>
        <Link asChild color="accent.fg" textDecoration="underline">
          <NextLink href="/shop">{tc("toShop")}</NextLink>
        </Link>
      </Stack>
    );
  }
  return (
    // 넓은 화면은 두 칸(목록 + 360px 요약), 좁은 화면은 한 칸으로 쌓인다.
    <Grid templateColumns={{ base: "1fr", lg: "1fr 360px" }} gap="8" alignItems="start">
      <Stack as="ul" listStyleType="none" gap="3">
        {lines.map((line) => {
          // 목록에서 사라진 상품(이름이 바뀌었거나 지워진 것)은 건너뛴다.
          const product = findProduct(line.slug, catalog);
          if (!product) return null;
          const name = pick(product.name, locale);
          return (
            <Flex
              as="li"
              key={line.slug}
              gap="4"
              align="center"
              borderWidth="1px"
              borderColor="border"
              rounded="lg"
              p="3"
              bg="bg.panel"
            >
              <Box
                position="relative"
                w="20"
                h="20"
                flexShrink={0}
                rounded="md"
                overflow="hidden"
                bg="#e4e0d9"
              >
                {/* 바로 옆에 상품 이름 링크가 있으므로 그림은 장식(alt="")으로 둔다. */}
                <Image
                  src={productImagePath(product.slug)}
                  alt=""
                  fill
                  sizes="80px"
                  style={{ objectFit: "cover" }}
                />
              </Box>
              {/* minW="0": flex 안에서 긴 이름이 줄어들 수 있게 한다(없으면 상자가 내용만큼 버틴다). */}
              <Box flex="1" minW="0">
                <Link asChild fontWeight="700">
                  <NextLink href={`/shop/products/${product.slug}`}>{name}</NextLink>
                </Link>
                <Text fontSize="sm" color="fg.muted">
                  {formatKrw(salePrice(product), locale)}
                </Text>
              </Box>
              <HStack gap="1">
                {/* 아이콘만 있는 버튼이라 aria-label에 "○○ 수량 줄이기"처럼 상품 이름까지 넣는다(버튼이 줄마다 있어 구분이 필요하다). */}
                <IconButton
                  aria-label={t("decrease", { name })}
                  size="sm"
                  variant="outline"
                  // 0이 되면 cartActions.set이 그 줄을 지운다.
                  onClick={() => cartActions.set(line.slug, line.quantity - 1)}
                >
                  <LuMinus aria-hidden="true" />
                </IconButton>
                {/* aria-live="polite": 수량이 바뀌면 하던 말을 끊지 않고 새 값을 읽어 준다. */}
                <Text minW="6" textAlign="center" aria-live="polite">
                  {line.quantity}
                </Text>
                <IconButton
                  aria-label={t("increase", { name })}
                  size="sm"
                  variant="outline"
                  onClick={() => cartActions.set(line.slug, line.quantity + 1)}
                >
                  <LuPlus aria-hidden="true" />
                </IconButton>
              </HStack>
              <IconButton
                aria-label={t("remove", { name })}
                size="sm"
                variant="ghost"
                onClick={() => cartActions.set(line.slug, 0)}
              >
                <LuX aria-hidden="true" />
              </IconButton>
            </Flex>
          );
        })}
      </Stack>
      {/* 금액 요약. aria-labelledby로 제목과 이어 "결제 금액" 영역이라고 알려 준다. */}
      <Stack
        as="section"
        aria-labelledby="cart-summary"
        gap="3"
        borderWidth="1px"
        borderColor="border"
        rounded="xl"
        p="5"
        bg="bg.panel"
      >
        <Heading as="h2" id="cart-summary" size="md">
          {t("total")}
        </Heading>
        {/* <dl>: "항목 이름(dt) - 금액(dd)" 짝 */}
        <Box as="dl" display="grid" gridTemplateColumns="1fr auto" rowGap="2">
          <dt>{t("subtotal")}</dt>
          <Text as="dd" textAlign="end">
            {formatKrw(totals.subtotal, locale)}
          </Text>
          <dt>{t("discount")}</dt>
          <Text as="dd" textAlign="end" color="accent.fg">
            −{formatKrw(totals.discount, locale)}
          </Text>
          <dt>{t("shipping")}</dt>
          <Text as="dd" textAlign="end">
            {totals.shippingFee === 0 ? t("free") : formatKrw(totals.shippingFee, locale)}
          </Text>
          <Text as="dt" fontWeight="800" pt="2" borderTopWidth="1px">
            {t("total")}
          </Text>
          <Text as="dd" textAlign="end" fontWeight="800" pt="2" borderTopWidth="1px">
            {formatKrw(totals.total, locale)}
          </Text>
        </Box>
        <Text fontSize="sm" color="fg.muted">
          {t("freeShippingHint")}
        </Text>
        {/* asChild: 버튼 모양을 링크(<a>)에 입힌다. 화면을 옮기는 것은 링크, 동작을 하는 것은 버튼이 맞는 요소다. */}
        <Button asChild size="lg" rounded="full" bg="accent.solid" color="accent.contrast">
          <NextLink href="/checkout">{t("checkout")}</NextLink>
        </Button>
        <Button variant="ghost" size="sm" onClick={() => cartActions.clear()}>
          {t("clear")}
        </Button>
      </Stack>
    </Grid>
  );
}
