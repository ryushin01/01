import { Box, Flex, Grid, Heading, HStack, Link, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { LuArrowDown, LuArrowUpRight } from "react-icons/lu";
import { CATEGORIES, categorySummary, PRODUCTS } from "@/entities/product";
import { seoulTime } from "@/shared/lib";
import { readModelFiles } from "@/shared/lib/three/index.server";
import { HudFrame } from "@/shared/ui";
import { HeroPlanet } from "./hero-planet";

/**
 * 쇼핑몰 첫 화면의 히어로: 왼쪽 HUD 패널(제목·수치·버튼), 오른쪽 3D 행성(Window to Mars 첫 화면 구성).
 * 글과 수치는 서버 컴포넌트가 그리고, 3D 행성만 클라이언트 컴포넌트(HeroPlanet)다.
 */
export async function ShopHero() {
  const t = await getTranslations("shop");
  const tc = await getTranslations("categories");
  const locale = await getLocale();
  // 카테고리별 요약에서 전체 수치를 뽑는다: 할인 상품 수, 최대 할인율과 그 카테고리
  const summaries = CATEGORIES.map(categorySummary);
  const deals = PRODUCTS.filter((product) => product.discountRate > 0).length;
  const maxDeal = Math.max(...summaries.map((summary) => summary.maxDiscount));
  const best = summaries.find((summary) => summary.maxDiscount === maxDeal);
  // 패널에 보일 수치 넷
  const stats = [
    { label: t("stats.products"), value: String(PRODUCTS.length) },
    { label: t("stats.deals"), value: String(deals) },
    { label: t("stats.maxDeal"), value: `${maxDeal}%` },
    { label: t("stats.shipping"), value: t("shippingCutoff") },
  ];

  return (
    <Box
      as="section"
      aria-labelledby="shop-hero-title"
      position="relative"
      minH={{ base: "auto", lg: "calc(100dvh - 64px)" }}
      bg="#060505"
      bgImage="radial-gradient(ellipse at 30% 40%, rgba(176,74,26,0.28), transparent 60%), radial-gradient(ellipse at 85% 10%, rgba(80,96,170,0.22), transparent 55%)"
      color="#f2ece2"
      overflow="hidden"
    >
      {/* 행성 자리. 좁은 화면에서는 글 뒤에 흐리게 깔린다(opacity 0.45). */}
      <Box
        position="absolute"
        inset="0"
        left={{ base: "0", lg: "42%" }}
        opacity={{ base: 0.45, lg: 1 }}
      >
        <HeroPlanet
          // public/3d/shop-planet.glb(.gltf)가 있으면 기본 행성 대신 그 모델을 그린다(docs/3D_MODELS.md).
          modelUrl={readModelFiles()["shop-planet"]}
          // 위성 셋에 붙는 이름표(상담·이벤트·추천)
          labels={[
            { title: "CONSULT", detail: tc("suits.planet") },
            {
              title: "EVENT",
              detail: `${tc(`${best?.category ?? "rings"}.planet`)} · -${maxDeal}%`,
            },
            { title: "PICKS", detail: tc("rings.planet") },
          ]}
        />
      </Box>
      <Flex
        position="relative"
        maxW="7xl"
        mx="auto"
        px={{ base: "4", md: "8" }}
        py={{ base: "10", md: "16" }}
        minH="inherit"
        align="center"
      >
        <HudFrame maxW="lg" color="#f5efe9" bg="rgba(7,6,6,0.12)">
          <Stack gap="6">
            <HStack gap="2" color="#ff9a5c" fontSize="sm" fontWeight="700" letterSpacing="0.2em">
              <Box w="2" h="2" rounded="full" bg="#ff7a3a" aria-hidden="true" />
              <Text>{t("live")}</Text>
            </HStack>
            <Heading
              as="h1"
              id="shop-hero-title"
              fontSize={{ base: "3xl", md: "5xl" }}
              fontWeight="500"
              lineHeight="1.1"
              whiteSpace="pre-line"
            >
              {t("heroTitle")}
            </Heading>
            <Text color="#d9d1c4">{t("heroBody", { time: seoulTime(new Date(), locale) })}</Text>
            {/* 수치: <dl>을 두 칸 격자로. 홀수 번째 칸에만 왼쪽 선을 그어 칸을 나눈다. */}
            <Grid
              as="dl"
              templateColumns="1fr 1fr"
              borderTopWidth="1px"
              borderBottomWidth="1px"
              borderColor="whiteAlpha.300"
              py="5"
              rowGap="5"
            >
              {stats.map((stat, index) => (
                <Box
                  key={stat.label}
                  pl={index % 2 === 1 ? "5" : "0"}
                  borderLeftWidth={index % 2 === 1 ? "1px" : "0"}
                  borderColor="whiteAlpha.300"
                >
                  <Text
                    as="dt"
                    fontSize="xs"
                    letterSpacing="0.16em"
                    textTransform="uppercase"
                    color="#c8bfb1"
                  >
                    {stat.label}
                  </Text>
                  <Text as="dd" fontSize="lg" fontWeight="700" mt="1">
                    {stat.value}
                  </Text>
                </Box>
              ))}
            </Grid>
            <HStack gap="6" wrap="wrap">
              {/* "행성 탐사": 같은 화면의 지도(#planet-map)로 내려가는 링크 */}
              <Link
                asChild
                display="inline-flex"
                alignItems="center"
                gap="5"
                pl="7"
                pr="2"
                py="2"
                rounded="full"
                bg="#c24f17"
                boxShadow="0 0 28px rgba(224,102,42,0.35)"
                color="white"
                fontWeight="800"
                letterSpacing="0.18em"
                _hover={{ bg: "#a9461a", textDecoration: "none" }}
              >
                <NextLink href="#planet-map">
                  {t("enter")}
                  <Box
                    as="span"
                    display="grid"
                    placeItems="center"
                    w="11"
                    h="11"
                    rounded="full"
                    bg="white"
                    color="#a9461a"
                    aria-hidden="true"
                  >
                    <LuArrowDown />
                  </Box>
                </NextLink>
              </Link>
              <Link asChild color="#f2ece2" display="grid" _hover={{ color: "#ff9a5c" }}>
                <NextLink href="/recommend">
                  <Text as="span" fontWeight="800" letterSpacing="0.2em" fontSize="sm">
                    {t("makingOf")}
                  </Text>
                  <Text
                    as="span"
                    fontSize="sm"
                    color="#c8bfb1"
                    display="inline-flex"
                    alignItems="center"
                    gap="1"
                  >
                    {t("makingOfHint")} <LuArrowUpRight aria-hidden="true" />
                  </Text>
                </NextLink>
              </Link>
            </HStack>
          </Stack>
        </HudFrame>
      </Flex>
    </Box>
  );
}
