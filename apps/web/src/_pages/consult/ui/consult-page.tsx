import { Heading, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { mqttUrl, realtimeUrl } from "@/shared/config";
import { ConsultPanel } from "./consult-panel";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("consult");
  return { title: t("title") };
}

export async function ConsultPage() {
  const t = await getTranslations("consult");
  return (
    <Stack maxW="3xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      <Heading as="h1" size="3xl" fontWeight="600">
        {t("title")}
      </Heading>
      <Text color="fg.muted">{t("intro")}</Text>
      <ConsultPanel socketUrl={realtimeUrl} mqttUrl={mqttUrl} />
    </Stack>
  );
}
