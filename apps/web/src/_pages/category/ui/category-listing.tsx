/**
 * 카테고리 상품 목록과 정렬 메뉴. 서버 모드와 정적 데모가 함께 쓴다(정렬 값만 다른 곳에서 온다).
 */
import { Box, HStack, Link, SimpleGrid } from "@chakra-ui/react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import {
  type Category,
  ProductCard,
  type ProductSort,
  productsIn,
  sortProducts,
} from "@/entities/product";

// 정렬 선택지: 주소에 쓰는 값(value)과 번역 문구의 키(key)
const SORTS: Array<{
  value: ProductSort;
  key: "sortPopular" | "sortPriceLow" | "sortPriceHigh" | "sortDiscount";
}> = [
  { value: "popular", key: "sortPopular" },
  { value: "price-asc", key: "sortPriceLow" },
  { value: "price-desc", key: "sortPriceHigh" },
  { value: "discount", key: "sortDiscount" },
];

/**
 * 정렬은 버튼이 아니라 링크(`?sort=…`)다. 주소로 상태를 나타내면 새로 고침·공유·뒤로 가기가 그대로 동작한다.
 */
export function CategoryListing({ category, sort }: { category: Category; sort: ProductSort }) {
  const t = useTranslations("category");
  const products = sortProducts(productsIn(category), sort);
  return (
    <>
      {/* 정렬 메뉴. 지금 고른 것에는 aria-current와 강조색 */}
      <Box as="nav" aria-label={t("sort")}>
        <HStack as="ul" listStyleType="none" gap="2" wrap="wrap">
          {SORTS.map((option) => (
            <li key={option.value}>
              <Link
                asChild
                display="inline-flex"
                minH="10"
                alignItems="center"
                px="4"
                rounded="full"
                borderWidth="1px"
                borderColor={sort === option.value ? "accent.solid" : "border"}
                color={sort === option.value ? "accent.fg" : "fg"}
                fontSize="sm"
              >
                <NextLink
                  href={`/shop/category/${category}?sort=${option.value}`}
                  aria-current={sort === option.value ? "true" : undefined}
                >
                  {t(option.key)}
                </NextLink>
              </Link>
            </li>
          ))}
        </HStack>
      </Box>
      {/* 좁은 화면 2열 → 3열 → 넓은 화면 4열 */}
      <SimpleGrid as="ul" listStyleType="none" columns={{ base: 2, md: 3, lg: 4 }} gap="4">
        {products.map((product, index) => (
          <li key={product.slug}>
            {/* 첫 줄(4개)의 그림은 화면에 바로 보이므로 먼저 받는다(priority). */}
            <ProductCard product={product} priority={index < 4} />
          </li>
        ))}
      </SimpleGrid>
    </>
  );
}
