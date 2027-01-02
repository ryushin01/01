"use client";

/**
 * 상품 상세의 본문(그림 | 이름·가격·정보·담기). 이름과 가격은 관리자가 고친 값이 있으면 그 값을 보여 준다.
 * 공개 데모는 고친 값을 브라우저에서 읽으므로 클라이언트 컴포넌트다(처음 HTML에는 코드의 값이 들어 있다).
 */
import { Badge, Box, Grid, Heading, HStack, Link, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useEffect } from "react";
import {
  PriceTag,
  type Product,
  ProductImage,
  pick,
  productImagePath,
  useEditedProduct,
} from "@/entities/product";
import { WishButton } from "@/features/wishlist";
import { AddToCart } from "./add-to-cart";
import { ImageZoom } from "./image-zoom";
import { StockText } from "./stock-text";
import { TryOn } from "./try-on";
import { Turntable } from "./turntable";

export function ProductDetail({ product: original, stock }: { product: Product; stock: number }) {
  const locale = useLocale();
  const t = useTranslations("product");
  const tc = useTranslations();
  const product = useEditedProduct(original);
  // 탭 제목은 서버가 원래 이름으로 적어 두므로, 관리자가 고친 이름이 있으면 바꿔 적는다.
  const titleFrom = pick(original.name, locale);
  const titleTo = pick(product.name, locale);
  useEffect(() => {
    if (titleFrom !== titleTo) document.title = document.title.replace(titleFrom, titleTo);
  }, [titleFrom, titleTo]);
  const name = pick(product.name, locale);
  // 넓은 화면은 좌우 두 칸(그림 | 정보), 좁은 화면은 위아래로 쌓인다.
  return (
    <Grid
      templateColumns={{ base: "1fr", md: "1fr 1fr" }}
      gap={{ base: "6", md: "12" }}
      alignItems="start"
    >
      {/* priority: 이 화면에서 가장 큰 그림이라 먼저 받는다. 대체 텍스트는 "○○ 상품 사진". */}
      {/* 그림 위에 "크게 보기" 버튼을 겹친다(ImageZoom이 절대 위치로 오른쪽 위에 놓임). */}
      {/* 다이얼이 상품의 끝을 덮지 않게 사진 아래를 늘린다. 늘린 자리는 같은 사진을 뒤집어 깔아 배경이 이어져 보인다. */}
      <Box position="relative" overflow="hidden" rounded="xl" pb={{ base: "16", md: "28" }}>
        <Box
          aria-hidden="true"
          position="absolute"
          insetX="0"
          bottom="0"
          h={{ base: "20", md: "32" }}
          bgImage={`url(${productImagePath(product.slug)})`}
          bgSize="100% auto"
          bgPos="bottom"
          transform="scaleY(-1)"
        />
        <Box position="relative">
          <ProductImage slug={product.slug} alt={t("imageAlt", { name })} priority />
        </Box>
        {/* 사진 아래의 다이얼로 상품을 돌려 본다 */}
        <Turntable slug={product.slug} name={name} />
        <ImageZoom src={productImagePath(product.slug)} name={name} alt={t("imageAlt", { name })} />
      </Box>
      <Stack gap="5">
        {/* 카테고리로 돌아가는 링크(작은 대문자) */}
        <Link
          asChild
          fontSize="sm"
          color="accent.fg"
          letterSpacing="0.16em"
          textTransform="uppercase"
        >
          <NextLink href={`/shop/category/${product.category}`}>
            {tc(`categories.${product.category}.name`)}
          </NextLink>
        </Link>
        <Heading as="h1" size="3xl" fontWeight="600">
          {name}
        </Heading>
        <Text color="fg.muted">{pick(product.summary, locale)}</Text>
        <PriceTag product={product} size="lg" />
        {/* 상품 정보: <dl>의 "이름(dt) - 값(dd)" 짝을 두 칸 격자로 놓는다. */}
        <Box
          as="dl"
          display="grid"
          gridTemplateColumns="auto 1fr"
          columnGap="6"
          rowGap="2"
          fontSize="sm"
        >
          <Text as="dt" color="fg.muted">
            {t("material")}
          </Text>
          <Text as="dd">{pick(product.material, locale)}</Text>
          <Text as="dt" color="fg.muted">
            {t("occasions")}
          </Text>
          <HStack as="dd" gap="1" wrap="wrap">
            {product.occasions.map((occasion) => (
              <Badge key={occasion} variant="outline">
                {tc(`occasions.${occasion}`)}
              </Badge>
            ))}
          </HStack>
          <Text as="dt" color="fg.muted">
            {t("styles")}
          </Text>
          <HStack as="dd" gap="1" wrap="wrap">
            {product.styles.map((style) => (
              <Badge key={style} variant="outline">
                {tc(`styles.${style}`)}
              </Badge>
            ))}
          </HStack>
          {/* 재고: 관리자가 고친 값을 반영한다(공개 데모는 브라우저에서 읽으므로 클라이언트 컴포넌트) */}
          <StockText slug={product.slug} stock={stock} />
          <dd />
        </Box>
        {/* 재고가 0이면 담기 버튼을 잠근다(AddToCart 안에서). */}
        <AddToCart slug={product.slug} name={name} stock={stock} />
        {/* 찜 버튼. 상세에서는 그림 위가 아니라 담기 버튼 아래에 둔다. */}
        <HStack gap="2">
          <WishButton slug={product.slug} name={name} />
          <Text fontSize="sm" color="fg.muted">
            {t("wishHint")}
          </Text>
        </HStack>
        {/* 선글라스만 가상 착용을 보여 준다. render.kind로 좁혔기 때문에 TryOn에 선글라스 값만 넘어간다. */}
        {product.render.kind === "sunglasses" ? <TryOn spec={product.render} name={name} /> : null}
      </Stack>
    </Grid>
  );
}
