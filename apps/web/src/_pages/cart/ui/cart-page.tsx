/**
 * 장바구니 화면(`/cart`). 제목은 서버 컴포넌트가 그리고, 장바구니 내용은 브라우저 저장소에 있어 클라이언트 컴포넌트(CartView)가 그린다.
 */
import { Heading, Stack } from "@chakra-ui/react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CartView } from "./cart-view";

// 탭 제목: "장바구니 · 01"(루트 레이아웃의 template이 뒤를 붙인다)
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("cart");
  return { title: t("title") };
}

export async function CartPage() {
  const t = await getTranslations("cart");
  return (
    <Stack maxW="7xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      <Heading as="h1" size="3xl" fontWeight="600">
        {t("title")}
      </Heading>
      <CartView />
    </Stack>
  );
}
