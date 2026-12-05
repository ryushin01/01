import { Box, Heading, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { CATEGORIES, parseCategory, parseSort, productsIn } from "@/entities/product";
import { isDemo } from "@/shared/config";
import { pageMetadata } from "@/shared/seo";
import { CategoryListing } from "./category-listing";
import { SearchCategoryListing } from "./search-category-listing";

interface Props {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ sort?: string }>;
}

/** 정적 데모는 카테고리 화면을 모두 미리 만든다(서버 모드는 요청 때 그려 두지 않는다, product-page 참고). */
export const generateStaticParams = isDemo
  ? (): Array<{ category: string }> => CATEGORIES.map((category) => ({ category }))
  : undefined;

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

export async function CategoryPage({ params, searchParams }: Props) {
  const category = parseCategory((await params).category);
  if (!category) notFound();
  const t = await getTranslations("category");
  const tc = await getTranslations("categories");
  const count = productsIn(category).length;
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
          {tc(`${category}.blurb`)} · {t("count", { count })}
        </Text>
      </Box>
      {isDemo ? (
        // 정적 데모: ?sort=를 브라우저에서 읽는다. 미리 만든 HTML은 기본 정렬(인기순)이다.
        <Suspense fallback={<CategoryListing category={category} sort="popular" />}>
          <SearchCategoryListing category={category} />
        </Suspense>
      ) : (
        <CategoryListing category={category} sort={parseSort((await searchParams).sort)} />
      )}
    </Stack>
  );
}
