"use client";

import { Text } from "@chakra-ui/react";
import { useTranslations } from "next-intl";

/** 브라우저에서 데이터를 읽는 동안의 안내(정적 데모의 로그인 뒤 화면) */
export function LoadingStatus() {
  const t = useTranslations("common");
  return (
    <Text role="status" aria-busy="true" color="fg.muted" py="10">
      {t("loading")}
    </Text>
  );
}
