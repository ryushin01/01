/**
 * 카테고리 할인 목록 화면(`/event/<카테고리>`).
 */
import { Box, Heading, Link, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import Image from "next/image";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense, ViewTransition } from "react";
import {
  CATEGORIES,
  categorySummary,
  dealTitleTransitionName,
  parseCategory,
} from "@/entities/product";
import { isDemo } from "@/shared/config";
import { pageMetadata } from "@/shared/seo";
import { DealsListing, parsePage } from "./deals-listing";
import { SearchDealsListing } from "./search-deals-listing";

interface Props {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ page?: string }>;
}

// 정적 데모는 여섯 카테고리의 할인 화면을 빌드 때 미리 만든다(서버 모드는 요청 때 그리므로 두지 않는다. product-page 참고).
export const generateStaticParams = isDemo
  ? (): Array<{ category: string }> => CATEGORIES.map((category) => ({ category }))
  : undefined;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = parseCategory((await params).category);
  if (!category) return {};
  const t = await getTranslations("event");
  const tc = await getTranslations("categories");
  const tb = await getTranslations("common");
  return pageMetadata({
    title: t("listTitle", { category: tc(`${category}.name`) }),
    description: tc(`${category}.blurb`),
    path: `/event/${category}`,
    siteName: tb("brandLong"),
    locale: await getLocale(),
  });
}

/**
 * 구성: 위에 이벤트 배너, 가운데 할인 상품, 아래 페이지 이동
 */
export async function EventDealsPage({ params, searchParams }: Props) {
  const category = parseCategory((await params).category);
  if (!category) notFound();
  const t = await getTranslations("event");
  const tc = await getTranslations("categories");
  const summary = categorySummary(category);
  const name = tc(`${category}.name`);

  return (
    <Stack gap="10" pb="6">
      {/* 이벤트 배너: 물감이 번진 종이 위에 할인율이 가장 큰 상품 */}
      <Box
        as="section"
        aria-labelledby="deal-banner"
        position="relative"
        overflow="hidden"
        mt="calc(var(--header-height) * -1)"
        pt="var(--header-height)"
        bgImage="radial-gradient(60% 90% at 78% 40%, #eebcc4, transparent 70%), radial-gradient(50% 80% at 52% 100%, #f4d2d6, transparent 75%), linear-gradient(120deg, #f8eee6, #f7dfe0)"
      >
        <Box
          maxW="7xl"
          mx="auto"
          px={{ base: "4", md: "8" }}
          py={{ base: "8", md: "14" }}
          display="grid"
          gridTemplateColumns={{ base: "1fr", md: "1.2fr 1fr" }}
          alignItems="center"
          gap="6"
        >
          <Stack gap="4">
            {/* 화면 전환: 이벤트 화면의 할인 목록 제목에서 이어지는 자리 */}
            <ViewTransition
              name={dealTitleTransitionName(category)}
              share="deal-title"
              default="none"
            >
              <Heading
                as="h1"
                id="deal-banner"
                fontSize={{ base: "4xl", md: "6xl" }}
                lineHeight="1.1"
                fontWeight="600"
                letterSpacing="-0.04em"
                wordBreak="keep-all"
              >
                {t("bannerTitle", { category: name, max: summary.maxDiscount })}
              </Heading>
            </ViewTransition>
            <Text>{t("bannerBody")}</Text>
            <Link asChild fontSize="sm" color="fg" textDecoration="underline">
              <NextLink href="/event">{t("allDeals")}</NextLink>
            </Link>
          </Stack>
          <Image
            src={`/event/${category}.webp`}
            alt=""
            width={900}
            height={900}
            priority
            style={{ width: "min(100%, 380px)", height: "auto", justifySelf: "center" }}
          />
        </Box>
      </Box>

      {isDemo ? (
        // 정적 데모: 미리 만든 HTML은 1쪽이고, 브라우저에서 ?page=를 읽어 그 쪽을 그린다.
        <Suspense fallback={<DealsListing category={category} requested={1} />}>
          <SearchDealsListing category={category} />
        </Suspense>
      ) : (
        // 서버 모드: 서버가 searchParams를 읽어 그 쪽을 바로 그린다.
        <DealsListing category={category} requested={parsePage((await searchParams).page)} />
      )}
    </Stack>
  );
}
