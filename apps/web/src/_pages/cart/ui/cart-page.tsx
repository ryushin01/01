import { Heading, Stack } from "@chakra-ui/react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CartView } from "./cart-view";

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
