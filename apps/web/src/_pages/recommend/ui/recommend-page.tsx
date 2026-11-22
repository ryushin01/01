import { Heading, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { StyleQuiz } from "./style-quiz";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("recommend");
  return { title: t("title") };
}

export async function RecommendPage() {
  const t = await getTranslations("recommend");
  return (
    <Stack maxW="7xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      <Heading as="h1" size="3xl" fontWeight="600">
        {t("title")}
      </Heading>
      <Text color="fg.muted">{t("intro")}</Text>
      <StyleQuiz />
    </Stack>
  );
}
