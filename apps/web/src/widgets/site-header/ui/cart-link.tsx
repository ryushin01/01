"use client";

import { Link, VisuallyHidden } from "@chakra-ui/react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { useCartCount } from "@/entities/cart";

/**
 * 머리글의 장바구니 링크와 수량 배지.
 */
export function CartLink() {
  const t = useTranslations("common.nav");
  const count = useCartCount();
  return (
    <Link
      asChild
      display="inline-flex"
      alignItems="center"
      gap="2"
      minH="10"
      px="5"
      rounded="full"
      bg="accent.solid"
      color="accent.contrast"
      fontSize="sm"
      fontWeight="800"
      letterSpacing="0.06em"
      textTransform="uppercase"
      _hover={{ textDecoration: "none", opacity: 0.9 }}
    >
      <NextLink href="/cart">
        {t("cart")}
        {/* 눈에는 숫자만 보이지만 스크린 리더는 "장바구니 3개"로 읽는다. */}
        <VisuallyHidden> {t("cartCount", { count })}</VisuallyHidden>
        <span aria-hidden="true">{count}</span>
      </NextLink>
    </Link>
  );
}
