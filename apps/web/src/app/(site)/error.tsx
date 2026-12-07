"use client";

/**
 * 이 묶음의 화면을 그리다 오류가 나면 Next가 대신 보여 주는 화면(오류 경계).
 * 오류 경계는 브라우저에서 다시 그려야 하므로 반드시 클라이언트 컴포넌트("use client")여야 한다.
 */
import { Button, Heading, Stack, Text } from "@chakra-ui/react";
import { useTranslations } from "next-intl";

// reset: Next가 넘겨 주는 "다시 그려 보기" 함수. error는 받지만 내용을 화면에 드러내지 않는다(내부 정보일 수 있다).
export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("common");
  return (
    <Stack maxW="xl" mx="auto" px="4" py="20" gap="4" align="start">
      <Heading as="h1" size="2xl">
        {t("error")}
      </Heading>
      {/* 스크린 리더에 바로 알린다(role="alert"). 눈에는 위 제목이 보이므로 srOnly로 숨긴다. */}
      <Text role="alert" srOnly>
        {t("error")}
      </Text>
      <Button onClick={reset} rounded="full" bg="accent.solid" color="accent.contrast">
        {t("retry")}
      </Button>
    </Stack>
  );
}
