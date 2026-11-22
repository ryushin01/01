import { HStack, Text, VisuallyHidden } from "@chakra-ui/react";
import { useLocale, useTranslations } from "next-intl";
import { formatKrw, type Product, salePrice } from "../model/product";

export function PriceTag({ product, size = "md" }: { product: Product; size?: "md" | "lg" }) {
  const t = useTranslations("common.price");
  const locale = useLocale();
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
        <span aria-hidden="true">{product.discountRate}%</span>
      </Text>
      <Text fontWeight="700" fontSize={big ? "2xl" : "md"}>
        <VisuallyHidden>{t("sale")} </VisuallyHidden>
        {formatKrw(sale, locale)}
      </Text>
      <Text as="del" color="fg.muted" fontSize={big ? "md" : "sm"}>
        <VisuallyHidden>{t("original")} </VisuallyHidden>
        {formatKrw(product.price, locale)}
      </Text>
    </HStack>
  );
}
