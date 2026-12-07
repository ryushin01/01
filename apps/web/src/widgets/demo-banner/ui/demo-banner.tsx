import { Badge, Box, HStack, Text } from "@chakra-ui/react";
import { getTranslations } from "next-intl/server";
import { DemoReset } from "./demo-reset";

/**
 * 화면 맨 위의 데모 안내 띠: "공개 데모" 표시, 데이터가 이 브라우저에만 남는다는 안내, 초기화 버튼.
 * 글은 서버 컴포넌트가 그리고, 눌러야 하는 버튼만 클라이언트 컴포넌트(DemoReset)로 떼었다.
 */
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
