/**
 * 카테고리 할인 목록 화면(`/event/<카테고리>`).
 */
import { Box, Heading, Link, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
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
import { PLANET_LOOKS } from "@/shared/lib/three";
import { pageMetadata } from "@/shared/seo";
import { HudFrame } from "@/shared/ui";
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
  // 그 카테고리 행성의 색(이벤트 지도와 같은 팔레트)으로 배너의 행성을 그린다.
  const look = PLANET_LOOKS[category];
  const name = tc(`${category}.name`);
  const planet = tc(`${category}.planet`);

  return (
    <Stack gap="10" pb="6">
      {/* 이벤트 배너 */}
      <Box
        as="section"
        aria-labelledby="deal-banner"
        bg="#07070a"
        color="#e9e1d3"
        position="relative"
        overflow="hidden"
      >
        {/* 배너의 행성: 3D 대신 CSS 그러데이션과 그림자로 그린 원(장식) */}
        <Box
          aria-hidden="true"
          position="absolute"
          right={{ base: "-30%", md: "6%" }}
          top="50%"
          transform="translateY(-50%)"
          w={{ base: "80vw", md: "420px" }}
          aspectRatio="1"
          rounded="full"
          bgImage={`radial-gradient(circle at 32% 30%, ${look.palette[2]}, ${look.palette[1]} 45%, ${look.palette[0]} 75%)`}
          boxShadow={`0 0 80px ${look.atmosphere}55, inset -40px -30px 80px rgba(0,0,0,0.65)`}
          opacity={{ base: 0.45, md: 1 }}
        />
        <Box
          maxW="7xl"
          mx="auto"
          px={{ base: "4", md: "8" }}
          py={{ base: "10", md: "16" }}
          position="relative"
        >
          <HudFrame maxW="2xl" color="#e9e1d3" bg="rgba(7,7,10,0.6)">
            <Stack gap="4">
              <Text fontFamily="mono" fontSize="xs" letterSpacing="0.3em" color="#8fe39a">
                {t("bannerEyebrow", { planet: planet.toUpperCase() })}
              </Text>
              {/* 화면 전환: 이벤트 화면의 행성 목록 제목에서 이어지는 자리 */}
              <ViewTransition
                name={dealTitleTransitionName(category)}
                share="deal-title"
                default="none"
              >
                <Heading
                  as="h1"
                  id="deal-banner"
                  fontSize={{ base: "3xl", md: "5xl" }}
                  fontWeight="800"
                  textTransform="uppercase"
                  letterSpacing="0.03em"
                >
                  {t("bannerTitle", { category: name, max: summary.maxDiscount })}
                </Heading>
              </ViewTransition>
              <Text color="#c8bfb1">{t("bannerBody", { planet })}</Text>
              <Link asChild color="#ffb37f" fontSize="sm" textDecoration="underline">
                <NextLink href="/event">{t("allPlanets")}</NextLink>
              </Link>
            </Stack>
          </HudFrame>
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
