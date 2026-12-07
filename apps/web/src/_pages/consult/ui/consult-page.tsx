/**
 * 상담 화면(`/consult`). 제목과 소개는 서버 컴포넌트가 그리고, 대화창은 클라이언트 컴포넌트(ConsultPanel)다.
 */
import { Heading, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { mqttUrl, realtimeUrl } from "@/shared/config";
import { pageMetadata } from "@/shared/seo";
import { ConsultPanel } from "./consult-panel";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("consult");
  const tc = await getTranslations("common");
  return pageMetadata({
    title: t("title"),
    description: t("intro"),
    path: "/consult",
    siteName: tc("brandLong"),
    locale: await getLocale(),
  });
}

export async function ConsultPage() {
  const t = await getTranslations("consult");
  return (
    <Stack maxW="3xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      <Heading as="h1" size="3xl" fontWeight="600">
        {t("title")}
      </Heading>
      <Text color="fg.muted">{t("intro")}</Text>
      {/* 실시간 서버 주소(환경 변수)를 넘긴다. 둘 다 null이면(공개 데모) 처음부터 브라우저 안 상담 봇이다. */}
      <ConsultPanel socketUrl={realtimeUrl} mqttUrl={mqttUrl} />
    </Stack>
  );
}
