"use client";

/**
 * "최근 본 상품" 구역. 본 상품이 없으면 구역 자체를 그리지 않는다.
 */
import { Box, Button, HStack, Stack, Text } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { findProduct, ProductCard } from "@/entities/product";
import { recentActions, useRecentlyViewed } from "../model/recent";

/**
 * `exclude`: 지금 보고 있는 상품처럼 목록에서 뺄 slug. `limit`: 보여 줄 최대 개수.
 */
export function RecentProducts({ exclude, limit = 4 }: { exclude?: string; limit?: number }) {
  const t = useTranslations("recent");
  const products = useRecentlyViewed()
    .filter((slug) => slug !== exclude)
    // 저장된 slug가 지금 상품 목록에 없을 수 있다(상품이 빠졌거나 저장값이 바뀜). 있는 것만 남긴다.
    .flatMap((slug) => findProduct(slug) ?? [])
    .slice(0, limit);
  if (products.length === 0) return null;
  return (
    <Stack as="section" aria-labelledby="recent-title" gap="5">
      <HStack justify="space-between" align="center" wrap="wrap">
        {/* Heading 대신 Text as="h2"로 같은 크기를 준다(Heading 코드를 이 화면 번들에 더 싣지 않게). */}
        <Text as="h2" id="recent-title" textStyle="xl" fontWeight="600">
          {t("title")}
        </Text>
        <Button type="button" variant="ghost" size="sm" onClick={() => recentActions.clear()}>
          {t("clear")}
        </Button>
      </HStack>
      {/* 2열 → 4열 격자. SimpleGrid 대신 Box의 grid 속성(같은 까닭: 번들을 줄이려고) */}
      <Box
        as="ul"
        listStyleType="none"
        display="grid"
        gridTemplateColumns={{ base: "repeat(2, 1fr)", md: "repeat(4, 1fr)" }}
        gap="4"
      >
        {products.map((product) => (
          <Box as="li" key={product.slug}>
            {/* 같은 화면의 다른 구역에 같은 상품 카드가 있을 수 있어 그림 전환 이름을 붙이지 않는다(이름이 겹치면 전환이 깨진다). */}
            <ProductCard product={product} morph={false} />
          </Box>
        ))}
      </Box>
    </Stack>
  );
}
