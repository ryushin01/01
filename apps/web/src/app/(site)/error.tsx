"use client";

import { Button, Heading, Stack, Text } from "@chakra-ui/react";
import { useTranslations } from "next-intl";

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("common");
  return (
    <Stack maxW="xl" mx="auto" px="4" py="20" gap="4" align="start">
      <Heading as="h1" size="2xl">
        {t("error")}
      </Heading>
      <Text role="alert" srOnly>
        {t("error")}
      </Text>
      <Button onClick={reset} rounded="full" bg="accent.solid" color="accent.contrast">
        {t("retry")}
      </Button>
    </Stack>
  );
}
