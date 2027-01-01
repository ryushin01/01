"use client";

/**
 * 어두운·밝은 화면 전환 버튼.
 */
import { IconButton } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { LuMoon, LuSun } from "react-icons/lu";

// "아무것도 구독하지 않는" 구독 함수. 아래에서 마운트 여부만 알아내는 데 쓴다.
const noop = () => () => {};

export function ThemeToggle() {
  const t = useTranslations("common.theme");
  const { resolvedTheme, setTheme } = useTheme();
  // 마운트됐는지 알아내는 요령: 서버(와 하이드레이션 첫 그림)에서는 false, 브라우저에서는 true.
  // 서버는 사용자가 어떤 테마를 골랐는지 모르므로, 마운트 전에는 기본(밝은 화면)으로 그려 서버 HTML과 맞춘다.
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const dark = mounted && resolvedTheme === "dark";
  return (
    <IconButton
      variant="ghost"
      color="fg"
      size="sm"
      // 아이콘만 있는 버튼이라 aria-label로 이름을 준다. 이름은 "누르면 일어날 일"(밝은 화면으로)이다.
      aria-label={dark ? t("toLight") : t("toDark")}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      {dark ? <LuSun aria-hidden="true" /> : <LuMoon aria-hidden="true" />}
    </IconButton>
  );
}
