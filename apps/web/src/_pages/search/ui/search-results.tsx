"use client";

/**
 * 검색 입력칸과 결과 목록. 주소의 `?q=`가 검색어다(새로 고침·공유·뒤로 가기가 그대로 동작한다).
 * 상품 목록이 코드에 들어 있어 서버 없이 브라우저에서 바로 찾는다. 그래서 공개 데모와 오프라인에서도 된다.
 */
import { Box, Button, chakra, HStack, Input, Text } from "@chakra-ui/react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { type FormEvent, useId } from "react";
import { useCatalog } from "@/entities/product";
import { ProductGrid } from "@/widgets/product-grid";
import { SEARCH_MAX_LENGTH, searchProducts } from "../model/search";

export function SearchResults() {
  const t = useTranslations("search");
  const tc = useTranslations("categories");
  const router = useRouter();
  const query = (useSearchParams().get("q") ?? "").trim().slice(0, SEARCH_MAX_LENGTH);
  const inputId = useId();
  // 카테고리의 화면 이름("슈트", "Suits")으로도 찾을 수 있게 번역 문구를 넘긴다.
  const results = searchProducts(useCatalog(), query, (category) => tc(`${category}.name`));

  function submit(event: FormEvent<HTMLFormElement>) {
    // 기본 동작(페이지를 통째로 다시 받기)을 막고 주소만 바꾼다. 화면은 주소가 바뀐 것을 보고 다시 그려진다.
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("q");
    const next = typeof value === "string" ? value.trim() : "";
    router.push(next ? `/shop/search?q=${encodeURIComponent(next)}` : "/shop/search");
  }

  return (
    <>
      {/* role="search": 화면 낭독기가 "검색" 구역으로 알려 주어 바로 건너올 수 있다. */}
      {/* action·method: 자바스크립트가 아직 붙지 않았어도 제출하면 같은 주소(`?q=…`)로 간다. */}
      <chakra.form role="search" action="/shop/search" method="get" onSubmit={submit}>
        <chakra.label htmlFor={inputId} fontSize="sm" display="block" mb="1">
          {t("label")}
        </chakra.label>
        <HStack gap="2" maxW="xl">
          {/* key={query}: 주소의 검색어가 바뀌면(뒤로 가기 등) 입력칸을 새로 만들어 그 값을 다시 채운다. */}
          <Input
            key={query}
            id={inputId}
            name="q"
            type="search"
            size="lg"
            defaultValue={query}
            maxLength={SEARCH_MAX_LENGTH}
            autoComplete="off"
            placeholder={t("placeholder")}
          />
          <Button type="submit" size="lg" rounded="full" bg="accent.solid" color="accent.contrast">
            {t("submit")}
          </Button>
        </HStack>
      </chakra.form>
      {/* role="status": 검색할 때마다 바뀌는 안내(결과 수·없음)를 화면 낭독기가 읽어 준다. */}
      <Box role="status">
        <Text color="fg.muted">
          {query === ""
            ? t("hint")
            : results.length > 0
              ? t("results", { query, count: results.length })
              : t("empty", { query })}
        </Text>
      </Box>
      <ProductGrid products={results} priorityCount={4} />
    </>
  );
}
