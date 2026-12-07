/**
 * 찜 목록 화면(`/shop/wishlist`). 서버는 제목만 그리고 목록은 클라이언트 컴포넌트가 브라우저 저장소에서 읽는다.
 */
import { Heading, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { pageMetadata } from "@/shared/seo";
import { WishlistListing } from "./wishlist-listing";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("wishlist");
  const tc = await getTranslations("common");
  return pageMetadata({
    title: t("title"),
    description: t("note"),
    path: "/shop/wishlist",
    siteName: tc("brandLong"),
    locale: await getLocale(),
  });
}

export async function WishlistPage() {
  const t = await getTranslations("wishlist");
  return (
    <Stack maxW="7xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      <Stack gap="1">
        <Heading as="h1" size="3xl" fontWeight="600">
          {t("title")}
        </Heading>
        <Text color="fg.muted" fontSize="sm">
          {t("note")}
        </Text>
      </Stack>
      <WishlistListing />
    </Stack>
  );
}
