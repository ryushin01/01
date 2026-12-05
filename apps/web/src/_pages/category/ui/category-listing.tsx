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

const SORTS: Array<{
  value: ProductSort;
  key: "sortPopular" | "sortPriceLow" | "sortPriceHigh" | "sortDiscount";
}> = [
  { value: "popular", key: "sortPopular" },
  { value: "price-asc", key: "sortPriceLow" },
  { value: "price-desc", key: "sortPriceHigh" },
  { value: "discount", key: "sortDiscount" },
];

/** 정렬 메뉴와 상품 목록(서버 모드·정적 데모가 함께 쓴다) */
export function CategoryListing({ category, sort }: { category: Category; sort: ProductSort }) {
  const t = useTranslations("category");
  const products = sortProducts(productsIn(category), sort);
  return (
    <>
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
      <SimpleGrid as="ul" listStyleType="none" columns={{ base: 2, md: 3, lg: 4 }} gap="4">
        {products.map((product, index) => (
          <li key={product.slug}>
            <ProductCard product={product} priority={index < 4} />
          </li>
        ))}
      </SimpleGrid>
    </>
  );
}
