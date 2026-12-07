/**
 * 스타일 추천 화면(`/recommend`). 설문과 결과는 브라우저에서 바로 계산하므로 클라이언트 컴포넌트(StyleQuiz)다.
 */
import { Heading, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { pageMetadata } from "@/shared/seo";
import { StyleQuiz } from "./style-quiz";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("recommend");
  const tc = await getTranslations("common");
  return pageMetadata({
    title: t("title"),
    description: t("intro"),
    path: "/recommend",
    siteName: tc("brandLong"),
    locale: await getLocale(),
  });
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
