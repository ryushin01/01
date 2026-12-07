/**
 * 할인 상품 목록과 페이지 이동. 서버 모드와 정적 데모가 함께 쓴다(쪽 번호만 다른 곳에서 온다).
 */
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

// 한 쪽에 보일 상품 수
const PER_PAGE = 4;

/**
 * 주소의 쪽 번호를 숫자로 읽는다. 숫자가 아니면 1쪽이고, 범위를 벗어난 값은 paginate가 맞춘다.
 */
export function parsePage(value: string | null | undefined): number {
  const requested = Number(value ?? "1");
  return Number.isFinite(requested) ? requested : 1;
}

/**
 * requested: 주소가 요청한 쪽 번호(검사 전)
 */
export function DealsListing({ category, requested }: { category: Category; requested: number }) {
  const t = useTranslations("event");
  const tc = useTranslations("categories");
  // 할인 중인 상품을 PER_PAGE개씩 나눈 그 쪽
  const page = paginate(discountedIn(category), requested, PER_PAGE);
  const name = tc(`${category}.name`);
  // 쪽 번호로 주소를 만드는 함수. 페이지 이동도 버튼이 아니라 링크라 새로 고침·공유·뒤로 가기가 그대로 된다.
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
          {/* 앞의 두 개는 화면에 바로 보이므로 그림을 먼저 받는다. */}
          {page.items.map((product, index) => (
            <li key={product.slug}>
              <ProductCard product={product} priority={index < 2} />
            </li>
          ))}
        </SimpleGrid>
      </Stack>

      {/* 페이지 이동. <nav>에 이름(aria-label)을 붙여 머리글의 주 메뉴와 구분한다. */}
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
            {/* 이전 쪽이 없으면 링크 대신 흐린 모양만 그리고 보조기기에서는 숨긴다(누를 수 없는 링크를 만들지 않는다). */}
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
          {/* 쪽 번호. 지금 쪽에는 aria-current="page". 스크린 리더는 숨은 글과 함께 "3쪽"처럼 읽는다. */}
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
