import { Heading, Link, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { getTranslations } from "next-intl/server";

export async function NotFoundPage() {
  const t = await getTranslations("common");
  return (
    <Stack maxW="xl" mx="auto" px="4" py="20" gap="4" align="start">
      <Text fontFamily="mono" color="accent.fg">
        404
      </Text>
      <Heading as="h1" size="2xl">
        {t("notFound")}
      </Heading>
      <Link asChild color="accent.fg" textDecoration="underline">
        <NextLink href="/shop">{t("toShop")}</NextLink>
      </Link>
    </Stack>
  );
}
