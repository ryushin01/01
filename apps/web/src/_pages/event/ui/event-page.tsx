import { Box, Heading, Link, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { CATEGORIES, categorySummary, productsIn } from "@/entities/product";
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
  const planets = CATEGORIES.map((category) => {
    const summary = categorySummary(category);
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
      <EventPlanets planets={planets} />
      {/* 3D 없이도 쓸 수 있는 행성 목록 */}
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
                  <Box fontWeight="700">
                    {t("bannerTitle", {
                      category: tc(`${planet.category}.name`),
                      max: planet.maxDiscount,
                    })}
                  </Box>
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
