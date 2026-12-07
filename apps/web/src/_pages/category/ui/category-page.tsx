/**
 * 카테고리 화면(`/shop/category/<카테고리>`).
 */
import { Box, Heading, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense, ViewTransition } from "react";
import {
  CATEGORIES,
  categoryTitleTransitionName,
  parseCategory,
  parseSort,
  productsIn,
} from "@/entities/product";
import { isDemo } from "@/shared/config";
import { pageMetadata } from "@/shared/seo";
import { parsePriceRange, parseStyle } from "../model/filter";
import { CategoryListing } from "./category-listing";
import { SearchCategoryListing } from "./search-category-listing";

// Next 16에서는 params·searchParams가 Promise다. `await`로 꺼내 쓴다.
interface Props {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ sort?: string; price?: string; style?: string }>;
}

// 정적 데모는 여섯 카테고리 화면을 빌드 때 미리 만든다. 서버 모드는 요청 때 그리므로 두지 않는다
// (있으면 미리 만든 화면으로 여겨 요청 때 쿠키를 읽는 순간 500이 난다. product-page 참고).
export const generateStaticParams = isDemo
  ? (): Array<{ category: string }> => CATEGORIES.map((category) => ({ category }))
  : undefined;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // 주소의 값이 여섯 카테고리가 아니면 빈 메타데이터(화면 쪽에서 404를 띄운다)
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
  // notFound()는 예외를 던져 404 화면으로 넘긴다. 그래서 이 줄 뒤에서는 category가 null이 아니라고 TypeScript가 안다.
  if (!category) notFound();
  const t = await getTranslations("category");
  const tc = await getTranslations("categories");
  const count = productsIn(category).length;
  // 정적 데모에서는 서버가 주소의 물음표 뒷부분을 읽을 수 없다(빌드 때 한 번만 그리므로). 서버 모드에서만 읽는다.
  const query = isDemo ? null : await searchParams;
  return (
    <Stack maxW="7xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      <Box>
        <Text fontSize="xs" letterSpacing="0.2em" color="accent.fg" textTransform="uppercase">
          {tc(`${category}.planet`)}
        </Text>
        {/* 화면 전환: 메인의 카테고리 카드 제목에서 이어지는 자리(같은 전환 이름) */}
        <ViewTransition
          name={categoryTitleTransitionName(category)}
          share="category-title"
          default="none"
        >
          <Heading as="h1" size="3xl" fontWeight="600">
            {tc(`${category}.name`)}
          </Heading>
        </ViewTransition>
        <Text color="fg.muted">
          {tc(`${category}.blurb`)} · {t("count", { count })}
        </Text>
      </Box>
      {isDemo ? (
        // 정적 데모: 미리 만든 HTML은 기본 정렬(인기순)이고, 브라우저에서 ?sort=를 읽어 다시 정렬한다.
        // useSearchParams를 쓰는 컴포넌트는 Suspense로 감싸야 정적 내보내기가 된다. fallback이 미리 만든 HTML에 들어간다.
        <Suspense fallback={<CategoryListing category={category} sort="popular" />}>
          <SearchCategoryListing category={category} />
        </Suspense>
      ) : (
        // 서버 모드: 서버가 searchParams를 읽어 정렬하고 거른 결과를 바로 그린다.
        <CategoryListing
          category={category}
          sort={parseSort(query?.sort)}
          price={parsePriceRange(query?.price)}
          style={parseStyle(query?.style)}
        />
      )}
    </Stack>
  );
}
