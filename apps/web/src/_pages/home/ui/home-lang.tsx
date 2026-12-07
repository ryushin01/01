"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { setLocale } from "@/features/preferences";
import styles from "./home.module.css";

/**
 * 메인 메뉴 오른쪽 끝의 언어 전환(KO ↔ EN). 머리글의 LocaleSwitch와 같은 동작이고 모양만 메인에 맞췄다.
 */
export function HomeLang() {
  const t = useTranslations("common.locale");
  const locale = useLocale();
  const router = useRouter();
  // 전환이 끝날 때까지 버튼을 잠근다.
  const [pending, startTransition] = useTransition();
  const next = locale === "ko" ? "en" : "ko";
  return (
    <button
      type="button"
      className={styles.navLang}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await setLocale(next);
          router.refresh();
        })
      }
    >
      {/* 눈에는 "EN"만 보이고 스크린 리더는 "언어: EN"으로 읽는다. lang으로 그 언어의 발음을 쓰게 한다. */}
      <span className={styles.srOnly}>{t("label")}: </span>
      <span lang={next}>{next.toUpperCase()}</span>
    </button>
  );
}
