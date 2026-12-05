"use client";

import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { setLocale } from "@/features/preferences";
import styles from "./home.module.css";

/** 메뉴 오른쪽 끝의 언어 전환(KO ↔ EN). */
export function HomeLang() {
  const t = useTranslations("common.locale");
  const locale = useLocale();
  const router = useRouter();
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
      <span className={styles.srOnly}>{t("label")}: </span>
      <span lang={next}>{next.toUpperCase()}</span>
    </button>
  );
}
