"use client";

/**
 * 찜한 상품 목록. 찜 목록은 이 브라우저의 저장소에 있어 클라이언트 컴포넌트에서 읽는다.
 */
import { Button, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { findProduct, useCatalog } from "@/entities/product";
import { useWishlist } from "@/features/wishlist";
import { ProductGrid } from "@/widgets/product-grid";

export function WishlistListing() {
  const t = useTranslations("wishlist");
  // 저장된 slug 가운데 지금 상품 목록에 있는 것만 상품으로 바꾼다.
  const catalog = useCatalog();
  const products = useWishlist().flatMap((slug) => findProduct(slug, catalog) ?? []);
  return (
    <>
      {/* role="status": 찜을 풀어 개수가 바뀌면 화면 낭독기가 읽어 준다. */}
      <Text role="status" color="fg.muted">
        {products.length > 0 ? t("count", { count: products.length }) : t("empty")}
      </Text>
      {products.length > 0 ? (
        <ProductGrid products={products} priorityCount={4} />
      ) : (
        <Stack align="start">
          <Button asChild rounded="full" bg="accent.solid" color="accent.contrast">
            <NextLink href="/shop">{t("toShop")}</NextLink>
          </Button>
        </Stack>
      )}
    </>
  );
}
