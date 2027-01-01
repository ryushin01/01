"use client";

import { Button, VisuallyHidden } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { setLocale } from "../api/set-locale";

/**
 * 언어 전환 버튼(한국어 ↔ English). 머리글에 있다.
 */
export function LocaleSwitch() {
  const t = useTranslations("common.locale");
  const locale = useLocale();
  const router = useRouter();
  // useTransition: 급하지 않은 갱신을 "전환"으로 표시한다. pending은 전환이 끝날 때까지 true라 버튼을 잠가 두 번 누르지 못하게 한다.
  const [pending, startTransition] = useTransition();
  // 바꿀 언어(지금 언어의 반대)
  const next = locale === "ko" ? "en" : "ko";
  return (
    <Button
      variant="ghost"
      color="fg"
      size="sm"
      disabled={pending}
      onClick={() =>
        // 서버 모드: 쿠키를 바꾼 뒤 router.refresh()로 서버 컴포넌트를 새 언어로 다시 받는다. 데모는 setLocale이 페이지를 옮긴다.
        startTransition(async () => {
          await setLocale(next);
          router.refresh();
        })
      }
    >
      {/* 눈에는 "English"만 보이지만 스크린 리더는 "언어: English"로 읽는다. */}
      <VisuallyHidden>{t("label")}: </VisuallyHidden>
      {/* lang을 달아 스크린 리더가 그 언어의 발음으로 읽게 한다. */}
      <span lang={next}>{t(next)}</span>
    </Button>
  );
}
