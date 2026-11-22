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
import { findProduct, formatKrw, pick, productImagePath, salePrice } from "@/entities/product";

export function CartView() {
  const t = useTranslations("cart");
  const tc = useTranslations("common");
  const locale = useLocale();
  const lines = useCart();
  const totals = cartTotals(lines);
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
    <Grid templateColumns={{ base: "1fr", lg: "1fr 360px" }} gap="8" alignItems="start">
      <Stack as="ul" listStyleType="none" gap="3">
        {lines.map((line) => {
          const product = findProduct(line.slug);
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
                <Image
                  src={productImagePath(product.slug)}
                  alt=""
                  fill
                  sizes="80px"
                  style={{ objectFit: "cover" }}
                />
              </Box>
              <Box flex="1" minW="0">
                <Link asChild fontWeight="700">
                  <NextLink href={`/shop/products/${product.slug}`}>{name}</NextLink>
                </Link>
                <Text fontSize="sm" color="fg.muted">
                  {formatKrw(salePrice(product), locale)}
                </Text>
              </Box>
              <HStack gap="1">
                <IconButton
                  aria-label={t("decrease", { name })}
                  size="sm"
                  variant="outline"
                  onClick={() => cartActions.set(line.slug, line.quantity - 1)}
                >
                  <LuMinus aria-hidden="true" />
                </IconButton>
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
