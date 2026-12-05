import { Badge, Box, HStack, Text } from "@chakra-ui/react";
import { getTranslations } from "next-intl/server";
import { DemoReset } from "./demo-reset";

/** 데모 모드 안내(데모·브라우저 저장 안내와 초기화 버튼) */
export async function DemoBanner() {
  const t = await getTranslations("common.demo");
  return (
    <Box bg="accent.muted" borderBottomWidth="1px" borderColor="accent.solid" px="4" py="2">
      <HStack maxW="7xl" mx="auto" gap="3" align="start">
        <Badge bg="accent.solid" color="accent.contrast" flexShrink={0}>
          {t("badge")}
        </Badge>
        <Text fontSize="sm" flex="1">
          {t("notice")}
        </Text>
        <DemoReset />
      </HStack>
    </Box>
  );
}
