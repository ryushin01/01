"use client";

/**
 * 상품 상세의 재고 표시("재고 12개" / "품절"). 관리자가 고친 재고를 반영한다(use-stock.ts).
 */
import { Text } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { useStock } from "../model/use-stock";

export function StockText({ slug, stock }: { slug: string; stock: number }) {
  const t = useTranslations("product");
  const count = useStock(slug, stock);
  return (
    <Text as="dt" color="fg.muted">
      {count === 0 ? t("soldOut") : t("stock", { count })}
    </Text>
  );
}
