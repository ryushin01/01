/**
 * 쇼핑몰 첫 화면(`/shop`): 사진 벽 → 카테고리 목록 → 오늘의 추천.
 */
import { CATEGORIES, recommend } from "@01/catalog";
import { Box, Button, Flex, Heading, SimpleGrid, Stack } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ProductCard } from "@/entities/product";
import { pageMetadata } from "@/shared/seo";
import { PhotoWall } from "./photo-wall";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common.nav");
  const tc = await getTranslations("common");
  return pageMetadata({
    title: t("shop"),
    description: tc("tagline"),
    path: "/shop",
    siteName: tc("brandLong"),
    locale: await getLocale(),
  });
}

export async function ShopPage() {
  const t = await getTranslations("shop");
  const tName = await getTranslations("categories");
  // "새로 들어온 상품" 여덟 개(볼드·클래식 스타일 위주로 추천 함수가 고른다)
  const picks = recommend({ styles: ["bold", "classic"], limit: 8 });
  return (
    <>
      <PhotoWall />
      <Stack
        as="section"
        aria-labelledby="picks-title"
        maxW="7xl"
        mx="auto"
        px={{ base: "4", md: "8" }}
        pt="16"
        gap="6"
        id="shop-list"
        tabIndex={-1}
        scrollMarginTop="20"
      >
        {/* 사진 벽 대신 목록으로 고르는 길 */}
        <Box asChild>
          <nav aria-label={t("list")}>
            <Flex as="ul" listStyleType="none" wrap="wrap" gap="2">
              {CATEGORIES.map((category) => (
                <li key={category}>
                  <Button asChild variant="outline" size="lg" rounded="lg">
                    <NextLink href={`/shop/category/${category}`}>
                      {tName(`${category}.name`)}
                    </NextLink>
                  </Button>
                </li>
              ))}
            </Flex>
          </nav>
        </Box>
        <Heading as="h2" id="picks-title" size="2xl" fontWeight="500">
          {t("newArrivals")}
        </Heading>
        <SimpleGrid as="ul" listStyleType="none" columns={{ base: 2, md: 4 }} gap="4">
          {picks.map(({ product }) => (
            <Box as="li" key={product.slug}>
              <ProductCard product={product} />
            </Box>
          ))}
        </SimpleGrid>
      </Stack>
    </>
  );
}
