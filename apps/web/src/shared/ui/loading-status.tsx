"use client";

import { Text } from "@chakra-ui/react";
import { useTranslations } from "next-intl";

/**
 * 브라우저에서 데이터를 읽는 동안의 안내(정적 데모의 로그인 뒤 화면).
 * role="status"는 스크린 리더가 내용을 읽어 주는 영역, aria-busy는 "아직 바뀌는 중"이라는 표시다.
 */
export function LoadingStatus() {
  const t = useTranslations("common");
  return (
    <Text role="status" aria-busy="true" color="fg.muted" py="10">
      {t("loading")}
    </Text>
  );
}
