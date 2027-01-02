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
    // 관리 화면은 밝은 화면을 고른 사람에게도 어둡다. 바깥에서 dark를 켜야 입력칸·단추·배지까지 어두운 쪽 색이 되고,
    // 그 안의 data-theme이 관리 화면의 색을 덮어쓴다.
    <Box className={theme === "admin" ? "dark" : undefined} colorPalette="gray">
      <Box data-theme={theme} bg="bg" color="fg" minH="100dvh">
        {children}
      </Box>
    </Box>
  );
}
