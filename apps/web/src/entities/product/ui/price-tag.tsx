"use client";

import { HStack, Text, VisuallyHidden } from "@chakra-ui/react";
import { useLocale, useTranslations } from "next-intl";
import { useEditedProduct } from "../model/edits";
import { formatKrw, type Product, salePrice } from "../model/product";

/**
 * 가격표. 할인이 없으면 가격만, 있으면 "할인율 · 할인가 · 정가(취소선)"를 보여 준다.
 * 스크린 리더는 취소선을 읽지 못하므로 VisuallyHidden(눈에는 안 보이고 읽히기만 하는 글)으로
 * "20% 할인", "할인가", "정가"를 덧붙여 어떤 숫자가 무엇인지 알 수 있게 한다.
 */
export function PriceTag({
  product: original,
  size = "md",
}: {
  product: Product;
  size?: "md" | "lg";
}) {
  const t = useTranslations("common.price");
  const locale = useLocale();
  // 관리자가 고친 이름·정가가 있으면 그 값으로 그린다.
  const product = useEditedProduct(original);
  const sale = salePrice(product);
  const big = size === "lg";
  if (product.discountRate === 0) {
    return (
      <Text fontWeight="700" fontSize={big ? "2xl" : "md"}>
        {formatKrw(product.price, locale)}
      </Text>
    );
  }
  return (
    <HStack gap="2" wrap="wrap" align="baseline">
      <Text fontWeight="800" color="accent.fg" fontSize={big ? "2xl" : "md"}>
        <VisuallyHidden>{t("off", { rate: product.discountRate })} </VisuallyHidden>
        {/* 눈에 보이는 "20%"는 위의 숨은 글과 겹치므로 스크린 리더에는 숨긴다. */}
        <span aria-hidden="true">{product.discountRate}%</span>
      </Text>
      <Text fontWeight="700" fontSize={big ? "2xl" : "md"}>
        <VisuallyHidden>{t("sale")} </VisuallyHidden>
        {formatKrw(sale, locale)}
      </Text>
      {/* <del>: "지워진 글"을 뜻하는 HTML 요소. 취소선으로 보인다. */}
      <Text as="del" color="fg.muted" fontSize={big ? "md" : "sm"}>
        <VisuallyHidden>{t("original")} </VisuallyHidden>
        {formatKrw(product.price, locale)}
      </Text>
    </HStack>
  );
}
