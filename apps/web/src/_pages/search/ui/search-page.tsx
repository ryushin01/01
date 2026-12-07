/**
 * 상품 검색 화면(`/shop/search?q=…`). 서버는 제목만 그리고, 검색어 읽기와 결과는 클라이언트 컴포넌트가 맡는다.
 */
import { Heading, Stack } from "@chakra-ui/react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { pageMetadata } from "@/shared/seo";
import { SearchResults } from "./search-results";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("search");
  const tc = await getTranslations("common");
  return pageMetadata({
    title: t("title"),
    description: t("hint"),
    path: "/shop/search",
    siteName: tc("brandLong"),
    locale: await getLocale(),
  });
}

export async function SearchPage() {
  const t = await getTranslations("search");
  return (
    <Stack maxW="7xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      <Heading as="h1" size="3xl" fontWeight="600">
        {t("title")}
      </Heading>
      {/* useSearchParams를 쓰는 컴포넌트는 Suspense로 감싸야 정적 내보내기 빌드가 된다(주소는 브라우저에서만 알 수 있어서). */}
      <Suspense fallback={null}>
        <SearchResults />
      </Suspense>
    </Stack>
  );
}
