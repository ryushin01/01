"use client";

import { IconButton } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { LuMoon, LuSun } from "react-icons/lu";

const noop = () => () => {};

export function ThemeToggle() {
  const t = useTranslations("common.theme");
  const { resolvedTheme, setTheme } = useTheme();
  // 서버 렌더와 첫 화면이 같도록 마운트 뒤에만 실제 테마를 쓴다.
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const dark = !mounted || resolvedTheme !== "light";
  return (
    <IconButton
      variant="ghost"
      size="sm"
      aria-label={dark ? t("toLight") : t("toDark")}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      {dark ? <LuSun aria-hidden="true" /> : <LuMoon aria-hidden="true" />}
    </IconButton>
  );
}
