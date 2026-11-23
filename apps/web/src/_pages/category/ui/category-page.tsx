import { Box, Heading, HStack, Link, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import {
  ProductCard,
  type ProductSort,
  parseCategory,
  parseSort,
  productsIn,
  sortProducts,
} from "@/entities/product";
import { pageMetadata } from "@/shared/seo";

interface Props {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ sort?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = parseCategory((await params).category);
  if (!category) return {};
  const t = await getTranslations("categories");
  const tc = await getTranslations("common");
  return pageMetadata({
    title: t(`${category}.name`),
    description: t(`${category}.blurb`),
    path: `/shop/category/${category}`,
    siteName: tc("brandLong"),
    locale: await getLocale(),
  });
}

const SORTS: Array<{
  value: ProductSort;
  key: "sortPopular" | "sortPriceLow" | "sortPriceHigh" | "sortDiscount";
}> = [
  { value: "popular", key: "sortPopular" },
  { value: "price-asc", key: "sortPriceLow" },
  { value: "price-desc", key: "sortPriceHigh" },
  { value: "discount", key: "sortDiscount" },
];

export async function CategoryPage({ params, searchParams }: Props) {
  const category = parseCategory((await params).category);
  if (!category) notFound();
  const sort = parseSort((await searchParams).sort);
  const t = await getTranslations("category");
  const tc = await getTranslations("categories");
  const products = sortProducts(productsIn(category), sort);
  return (
    <Stack maxW="7xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      <Box>
        <Text fontSize="xs" letterSpacing="0.2em" color="accent.fg" textTransform="uppercase">
          {tc(`${category}.planet`)}
        </Text>
        <Heading as="h1" size="3xl" fontWeight="600">
          {tc(`${category}.name`)}
        </Heading>
        <Text color="fg.muted">
          {tc(`${category}.blurb`)} · {t("count", { count: products.length })}
        </Text>
      </Box>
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
    </Stack>
  );
}
