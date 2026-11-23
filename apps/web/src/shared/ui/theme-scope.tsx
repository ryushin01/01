"use client";

import { Box } from "@chakra-ui/react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { themeForPath } from "./theme-palettes";

/**
 * 화면마다 다른 테마(인트로·이벤트·쇼핑몰)를 켜는 범위.
 * `data-theme`에 맞는 색 변수 덮어쓰기는 theme.ts의 globalCss에 있다.
 * 경로는 서버 렌더에서도 알 수 있어 첫 화면부터 맞는 색으로 그려진다.
 */
export function ThemeScope({ children }: { children: ReactNode }) {
  const theme = themeForPath(usePathname());
  return (
    <Box data-theme={theme} bg="bg" color="fg" minH="100dvh">
      {children}
    </Box>
  );
}
