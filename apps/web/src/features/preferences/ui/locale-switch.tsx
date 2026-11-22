"use client";

import { Button, VisuallyHidden } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { setLocale } from "../api/set-locale";

/** 한국어 ↔ English */
export function LocaleSwitch() {
  const t = useTranslations("common.locale");
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const next = locale === "ko" ? "en" : "ko";
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await setLocale(next);
          router.refresh();
        })
      }
    >
      <VisuallyHidden>{t("label")}: </VisuallyHidden>
      <span lang={next}>{t(next)}</span>
    </Button>
  );
}
