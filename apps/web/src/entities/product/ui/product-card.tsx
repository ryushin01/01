import { Badge, Box, Text } from "@chakra-ui/react";
import Image from "next/image";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { pick } from "../model/localize";
import { type Product, productImagePath } from "../model/product";
import { PriceTag } from "./price-tag";

/** 상품 카드. 카드 전체가 상세로 가는 링크 하나다. */
export function ProductCard({
  product,
  priority = false,
}: {
  product: Product;
  priority?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("categories");
  const name = pick(product.name, locale);
  return (
    <Box
      asChild
      display="flex"
      flexDirection="column"
      gap="3"
      rounded="lg"
      borderWidth="1px"
      borderColor="border"
      bg="bg.panel"
      p="3"
      transition="border-color 0.2s, transform 0.2s"
      _hover={{ borderColor: "accent.solid", transform: "translateY(-2px)" }}
      height="full"
    >
      <NextLink href={`/shop/products/${product.slug}`}>
        <Box position="relative" aspectRatio="1" overflow="hidden" rounded="md" bg="#e4e0d9">
          <Image
            src={productImagePath(product.slug)}
            alt=""
            fill
            sizes="(max-width: 768px) 50vw, 25vw"
            priority={priority}
            style={{ objectFit: "cover" }}
          />
          {product.discountRate > 0 ? (
            <Badge
              position="absolute"
              top="2"
              left="2"
              bg="mars.800"
              color="white"
              fontWeight="800"
              aria-hidden="true"
            >
              -{product.discountRate}%
            </Badge>
          ) : null}
        </Box>
        <Box>
          <Text fontSize="xs" color="fg.muted" letterSpacing="0.08em" textTransform="uppercase">
            {t(`${product.category}.name`)}
          </Text>
          <Text fontWeight="700" lineClamp={2}>
            {name}
          </Text>
        </Box>
        <Box mt="auto">
          <PriceTag product={product} />
        </Box>
      </NextLink>
    </Box>
  );
}
