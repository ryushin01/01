/**
 * 이벤트 화면(`/event`): 행성 지도(3D 연출) + 3D 없이도 쓸 수 있는 행성 목록.
 */
import { Box, Heading, Link, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ViewTransition } from "react";
import {
  CATEGORIES,
  categorySummary,
  dealTitleTransitionName,
  productsIn,
} from "@/entities/product";
import { readModelFiles } from "@/shared/lib/three/index.server";
import { pageMetadata } from "@/shared/seo";
import { EventPlanets } from "./event-planets";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common.nav");
  const te = await getTranslations("event");
  const tc = await getTranslations("common");
  return pageMetadata({
    title: t("event"),
    description: te("subtitle"),
    path: "/event",
    siteName: tc("brandLong"),
    locale: await getLocale(),
  });
}

export async function EventPage() {
  const t = await getTranslations("event");
  const tc = await getTranslations("categories");
  // 행성(카테고리)마다 할인 요약과, 카드에 보일 대표 상품(할인율이 가장 큰 것)을 서버에서 계산해 넘긴다.
  const planets = CATEGORIES.map((category) => {
    const summary = categorySummary(category);
    // sort는 원본을 바꾸므로 복사본(`[...배열]`)을 정렬한다. `[0]`은 없을 수도 있어 아래에서 `?.`로 다룬다.
    const cover = [...productsIn(category)].sort((a, b) => b.discountRate - a.discountRate)[0];
    return {
      category,
      dealCount: summary.dealCount,
      maxDiscount: summary.maxDiscount,
      coverSlug: cover?.slug ?? "",
    };
  });
  return (
    <>
      {/* public/3d의 event-*.glb(.gltf)가 있으면 그 행성 자리에 모델을 그린다(docs/3D_MODELS.md). */}
      <EventPlanets planets={planets} models={readModelFiles()} />
      {/* 3D 없이도 쓸 수 있는 행성 목록. 3D 지도는 장식이므로 같은 기능(카테고리 할인으로 가기)을 평범한 링크 목록으로도 늘 둔다. */}
      <Stack
        as="section"
        aria-labelledby="planet-list"
        maxW="7xl"
        mx="auto"
        px={{ base: "4", md: "8" }}
        pt="12"
        gap="5"
      >
        <Heading as="h2" id="planet-list" size="xl" fontWeight="600">
          {t("staticList")}
        </Heading>
        <SimpleGrid as="ul" listStyleType="none" columns={{ base: 1, sm: 2, lg: 3 }} gap="3">
          {planets.map((planet) => (
            <li key={planet.category}>
              <Link
                asChild
                display="block"
                borderWidth="1px"
                borderColor="border"
                rounded="lg"
                p="4"
                color="fg"
                _hover={{ borderColor: "accent.solid", textDecoration: "none" }}
              >
                <NextLink href={`/event/${planet.category}`}>
                  <Text
                    fontSize="xs"
                    letterSpacing="0.2em"
                    color="accent.fg"
                    textTransform="uppercase"
                  >
                    {tc(`${planet.category}.planet`)}
                  </Text>
                  {/* 화면 전환: 이 제목이 할인 목록 배너의 제목(h1)으로 이어진다. */}
                  <ViewTransition
                    name={dealTitleTransitionName(planet.category)}
                    share="deal-title"
                    default="none"
                  >
                    <Box fontWeight="700">
                      {t("bannerTitle", {
                        category: tc(`${planet.category}.name`),
                        max: planet.maxDiscount,
                      })}
                    </Box>
                  </ViewTransition>
                  <Text fontSize="sm" color="fg.muted">
                    {t("stats.items")} {planet.dealCount}
                  </Text>
                </NextLink>
              </Link>
            </li>
          ))}
        </SimpleGrid>
      </Stack>
    </>
  );
}
