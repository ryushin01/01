import { Badge, Box, Text } from "@chakra-ui/react";
import Image from "next/image";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { ViewTransition } from "react";
import { pick } from "../model/localize";
import { type Product, productImagePath, productImageTransitionName } from "../model/product";
import { PriceTag } from "./price-tag";

/** 상품 카드. 카드 전체가 상세로 가는 링크 하나다. */
export function ProductCard({
  product,
  priority = false,
  morph = true,
}: {
  product: Product;
  priority?: boolean;
  /**
   * 상세 화면으로 갈 때 그림이 이어지게 할지. 한 화면에 같은 상품 카드가 두 번 나올 수 있는 곳에서는
   * 한쪽을 false로 둔다(전환 이름이 겹치면 브라우저가 전환을 통째로 건너뛴다).
   */
  morph?: boolean;
}) {
  const locale = useLocale();
  const t = useTranslations("categories");
  const name = pick(product.name, locale);
  const image = (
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
  );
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
        {morph ? (
          // share: 같은 이름의 짝이 있을 때만 움직인다. default="none": 다른 전환에는 끼어들지 않는다.
          <ViewTransition
            name={productImageTransitionName(product.slug)}
            share="product-image"
            default="none"
          >
            {image}
          </ViewTransition>
        ) : (
          image
        )}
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
