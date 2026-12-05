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
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { LuChevronLeft, LuChevronRight } from "react-icons/lu";
import { type Category, ProductCard } from "@/entities/product";

const PER_PAGE = 4;

/** 쪽 번호를 읽는다(숫자가 아니면 1쪽, 범위는 paginate가 맞춘다). */
export function parsePage(value: string | null | undefined): number {
  const requested = Number(value ?? "1");
  return Number.isFinite(requested) ? requested : 1;
}

/** 할인 목록과 페이지 이동(서버 모드·정적 데모가 함께 쓴다) */
export function DealsListing({ category, requested }: { category: Category; requested: number }) {
  const t = useTranslations("event");
  const tc = useTranslations("categories");
  const page = paginate(discountedIn(category), requested, PER_PAGE);
  const name = tc(`${category}.name`);
  const href = (value: number) => `/event/${category}?page=${value}`;
  return (
    <>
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
    </>
  );
}
