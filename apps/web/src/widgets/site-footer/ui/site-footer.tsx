import { Box, Stack, Text } from "@chakra-ui/react";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/shared/ui";

/**
 * 바닥글: 로고, 한 줄 소개, 출처 고지(그림·글꼴·로고). 출처는 README와 같은 내용을 화면에도 둔다.
 */
export async function SiteFooter() {
  const t = await getTranslations("common");
  return (
    <Box as="footer" borderTopWidth="1px" borderColor="border" mt="16">
      <Stack
        maxW="7xl"
        mx="auto"
        px={{ base: "4", md: "8" }}
        py="10"
        gap="3"
        fontSize="sm"
        color="fg.muted"
      >
        <Logo size={22} />
        <Text>{t("tagline")}</Text>
        <Text fontWeight="700" color="fg">
          {t("footer.credits")}
        </Text>
        <Text>{t("footer.images")}</Text>
        <Text>{t("footer.fonts")}</Text>
        <Text>{t("footer.logo")}</Text>
      </Stack>
    </Box>
  );
}
