import { discountedIn, paginate } from "@01/catalog";
import {
  Box,
  Flex,
  Heading,
  HStack,
  Link,
  SimpleGrid,
  Stack,
  Text,
  VisuallyHidden,
} from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { categorySummary, ProductCard, parseCategory } from "@/entities/product";
import { PLANET_LOOKS } from "@/shared/lib/three";
import { pageMetadata } from "@/shared/seo";
import { HudFrame } from "@/shared/ui";

const PER_PAGE = 4;

interface Props {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ page?: string }>;
}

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

/** 카테고리 할인 목록: 위 이벤트 배너 · 가운데 할인 상품 · 아래 페이지 이동 */
export async function EventDealsPage({ params, searchParams }: Props) {
  const category = parseCategory((await params).category);
  if (!category) notFound();
  const requested = Number((await searchParams).page ?? "1");
  const t = await getTranslations("event");
  const tc = await getTranslations("categories");
  const summary = categorySummary(category);
  const page = paginate(
    discountedIn(category),
    Number.isFinite(requested) ? requested : 1,
    PER_PAGE,
  );
  const look = PLANET_LOOKS[category];
  const name = tc(`${category}.name`);
  const planet = tc(`${category}.planet`);
  const href = (value: number) => `/event/${category}?page=${value}`;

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
              <Text color="#c8bfb1">{t("bannerBody", { planet })}</Text>
              <Link asChild color="#ffb37f" fontSize="sm" textDecoration="underline">
                <NextLink href="/event">{t("allPlanets")}</NextLink>
              </Link>
            </Stack>
          </HudFrame>
        </Box>
      </Box>

      {/* 할인 목록 */}
      <Stack
        as="section"
        aria-labelledby="deal-list"
        maxW="7xl"
        mx="auto"
        px={{ base: "4", md: "8" }}
        gap="5"
        w="full"
      >
        <Flex justify="space-between" align="baseline" wrap="wrap" gap="2">
          <Heading as="h2" id="deal-list" size="xl" fontWeight="600">
            {t("listTitle", { category: name })}
          </Heading>
          <Text color="fg.muted">
            {t("page", { page: page.page })} / {page.totalPages}
          </Text>
        </Flex>
        <SimpleGrid as="ul" listStyleType="none" columns={{ base: 2, md: 4 }} gap="4">
          {page.items.map((product, index) => (
            <li key={product.slug}>
              <ProductCard product={product} priority={index < 2} />
            </li>
          ))}
        </SimpleGrid>
      </Stack>

      {/* 페이지 이동 */}
      <Box
        as="nav"
        aria-label={t("pagination")}
        maxW="7xl"
        mx="auto"
        px={{ base: "4", md: "8" }}
        w="full"
      >
        <HStack as="ul" listStyleType="none" justify="center" gap="2">
          <li>
            {page.page > 1 ? (
              <Link
                asChild
                display="grid"
                placeItems="center"
                w="11"
                h="11"
                rounded="full"
                borderWidth="1px"
                borderColor="border"
                aria-label={t("previous")}
              >
                <NextLink href={href(page.page - 1)}>
                  <LuChevronLeft aria-hidden="true" />
                </NextLink>
              </Link>
            ) : (
              <Box
                display="grid"
                placeItems="center"
                w="11"
                h="11"
                opacity="0.4"
                aria-hidden="true"
              >
                <LuChevronLeft />
              </Box>
            )}
          </li>
          {Array.from({ length: page.totalPages }, (_, index) => index + 1).map((value) => (
            <li key={value}>
              <Link
                asChild
                display="grid"
                placeItems="center"
                w="11"
                h="11"
                rounded="full"
                borderWidth="1px"
                borderColor={value === page.page ? "accent.solid" : "border"}
                bg={value === page.page ? "accent.solid" : "transparent"}
                color={value === page.page ? "accent.contrast" : "fg"}
                fontWeight="700"
              >
                <NextLink
                  href={href(value)}
                  aria-current={value === page.page ? "page" : undefined}
                >
                  <VisuallyHidden>{t("pagePrefix")} </VisuallyHidden>
                  {value}
                </NextLink>
              </Link>
            </li>
          ))}
          <li>
            {page.page < page.totalPages ? (
              <Link
                asChild
                display="grid"
                placeItems="center"
                w="11"
                h="11"
                rounded="full"
                borderWidth="1px"
                borderColor="border"
                aria-label={t("next")}
              >
                <NextLink href={href(page.page + 1)}>
                  <LuChevronRight aria-hidden="true" />
                </NextLink>
              </Link>
            ) : (
              <Box
                display="grid"
                placeItems="center"
                w="11"
                h="11"
                opacity="0.4"
                aria-hidden="true"
              >
                <LuChevronRight />
              </Box>
            )}
          </li>
        </HStack>
      </Box>
    </Stack>
  );
}
