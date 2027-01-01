"use client";

import { Box } from "@chakra-ui/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { themeForPath } from "./theme-palettes";

/**
 * 화면마다 다른 테마(메인·이벤트·쇼핑몰)를 켜는 범위.
 * `data-theme="event"`처럼 속성을 붙이면 theme.ts의 globalCss가 그 안의 색 변수를 덮어쓴다.
 * usePathname은 서버 렌더에서도 값을 주므로 첫 화면부터 맞는 색으로 그려진다(깜빡임 없음).
 */
export function ThemeScope({ children }: { children: ReactNode }) {
  const theme = themeForPath(usePathname());
  return (
    <Box
      data-theme={theme}
      // 이벤트의 우주는 밝은 화면을 골라도 어두우므로, 링크·단추의 기본 색도 어두운 화면 것을 쓴다.
      className={theme === "event" ? "dark" : undefined}
      bg="bg"
      color="fg"
      minH="100dvh"
    >
      {children}
    </Box>
  );
}
