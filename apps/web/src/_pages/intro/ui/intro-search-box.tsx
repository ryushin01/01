"use client";

import { Box, chakra, HStack, Link, Stack, Text, VisuallyHidden } from "@chakra-ui/react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";
import { LuSearch, LuX } from "react-icons/lu";
import type { Category } from "@/entities/product";
import { type SearchItem, searchItems } from "./intro-search";

/** 레퍼런스(Language Explorer)의 검색창 자리: 상품·카테고리를 찾아 바로 상세로 보낸다 */
export function IntroSearchBox({ items }: { items: readonly SearchItem[] }) {
  const t = useTranslations("intro.search");
  const tc = useTranslations("categories");
  const locale = useLocale();
  const router = useRouter();
  const inputId = useId();
  const [query, setQuery] = useState("");
  const results = searchItems(items, query, (category: Category) => tc(`${category}.name`));
  const hasQuery = query.trim().length > 0;

  return (
    <Box position="relative" w="full" maxW="1010px" textAlign="left">
      <chakra.form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          const first = results[0];
          if (first) router.push(`/shop/products/${first.slug}`);
        }}
      >
        <HStack
          h="14"
          px="5"
          gap="4"
          rounded="full"
          borderWidth="1px"
          borderColor="#5f6368"
          bg="rgba(0,0,0,0.45)"
          backdropFilter="blur(6px)"
          _focusWithin={{ outline: "2px solid #8ab4f8", outlineOffset: "2px" }}
        >
          <Box aria-hidden="true" color="#ffffff" fontSize="xl" display="grid">
            <LuSearch />
          </Box>
          <VisuallyHidden asChild>
            <label htmlFor={inputId}>{t("label")}</label>
          </VisuallyHidden>
          <chakra.input
            id={inputId}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("placeholder")}
            autoComplete="off"
            flex="1"
            minW="0"
            h="full"
            bg="transparent"
            color="#ffffff"
            fontSize="lg"
            outline="none"
            _placeholder={{ color: "#9aa0a6" }}
          />
          {hasQuery ? (
            <chakra.button
              type="button"
              aria-label={t("clear")}
              onClick={() => setQuery("")}
              display="grid"
              placeItems="center"
              w="11"
              h="11"
              rounded="full"
              color="#ffffff"
              fontSize="xl"
              _hover={{ bg: "whiteAlpha.200" }}
            >
              <LuX aria-hidden="true" />
            </chakra.button>
          ) : null}
        </HStack>
      </chakra.form>
      <VisuallyHidden role="status">
        {hasQuery ? (results.length > 0 ? t("count", { count: results.length }) : t("none")) : ""}
      </VisuallyHidden>
      {hasQuery ? (
        <Stack
          as="ul"
          position="absolute"
          top="calc(100% + 8px)"
          left="0"
          right="0"
          zIndex="5"
          gap="0"
          p="2"
          m="0"
          listStyleType="none"
          rounded="2xl"
          bg="#161717"
          borderWidth="1px"
          borderColor="#3c4043"
        >
          {results.length > 0 ? (
            results.map((item) => (
              <li key={item.slug}>
                <Link
                  asChild
                  display="flex"
                  justifyContent="space-between"
                  gap="4"
                  px="4"
                  py="3"
                  rounded="xl"
                  color="#ffffff"
                  _hover={{ bg: "#202124", textDecoration: "none" }}
                >
                  <NextLink href={`/shop/products/${item.slug}`}>
                    <span>{locale === "en" ? item.name.en : item.name.ko}</span>
                    <Text as="span" color="#9aa0a6" fontSize="sm">
                      {tc(`${item.category}.name`)}
                    </Text>
                  </NextLink>
                </Link>
              </li>
            ))
          ) : (
            <Text as="li" px="4" py="3" color="#9aa0a6" listStyleType="none">
              {t("none")}
            </Text>
          )}
        </Stack>
      ) : null}
    </Box>
  );
}
