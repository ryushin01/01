/**
 * 쇼핑몰 첫 화면(`/shop`): 행성 히어로 → 지형 지도 → 새로 들어온 상품.
 */
import { recommend } from "@01/catalog";
import { Box, Heading, SimpleGrid, Stack } from "@chakra-ui/react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { ProductCard } from "@/entities/product";
import { pageMetadata } from "@/shared/seo";
import { PlanetMap } from "./planet-map";
import { ShopHero } from "./shop-hero";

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
  // "새로 들어온 상품" 여덟 개(볼드·클래식 스타일 위주로 추천 함수가 고른다)
  const picks = recommend({ styles: ["bold", "classic"], limit: 8 });
  return (
    <>
      <ShopHero />
      <PlanetMap />
      <Stack
        as="section"
        aria-labelledby="picks-title"
        maxW="7xl"
        mx="auto"
        px={{ base: "4", md: "8" }}
        pt="16"
        gap="6"
      >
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
