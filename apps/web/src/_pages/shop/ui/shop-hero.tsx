import { Box, Flex, Grid, Heading, HStack, Link, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { LuArrowDown, LuArrowUpRight } from "react-icons/lu";
import { CATEGORIES, categorySummary, PRODUCTS } from "@/entities/product";
import { seoulTime } from "@/shared/lib";
import { HudFrame } from "@/shared/ui";
import { HeroPlanet } from "./hero-planet";

/** 쇼핑몰 첫 화면: 왼쪽 HUD 패널, 오른쪽 행성(windowtomars 첫 화면 구성) */
export async function ShopHero() {
  const t = await getTranslations("shop");
  const tc = await getTranslations("categories");
  const locale = await getLocale();
  const summaries = CATEGORIES.map(categorySummary);
  const deals = PRODUCTS.filter((product) => product.discountRate > 0).length;
  const maxDeal = Math.max(...summaries.map((summary) => summary.maxDiscount));
  const best = summaries.find((summary) => summary.maxDiscount === maxDeal);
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
      <Box
        position="absolute"
        inset="0"
        left={{ base: "0", lg: "42%" }}
        opacity={{ base: 0.45, lg: 1 }}
      >
        <HeroPlanet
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
