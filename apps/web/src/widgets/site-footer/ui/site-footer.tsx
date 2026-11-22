import { Box, Link, Stack, Text } from "@chakra-ui/react";
import { getTranslations } from "next-intl/server";
import { Logo } from "@/shared/ui";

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
        <Text>{t("footer.earth")}</Text>
        <Text>
          <Link
            href="https://www.flaticon.com/free-icons/crown"
            target="_blank"
            rel="noopener noreferrer"
            textDecoration="underline"
          >
            {t("footer.icon")}
          </Link>
        </Text>
      </Stack>
    </Box>
  );
}
