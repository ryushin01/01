"use client";

import { ChakraProvider } from "@chakra-ui/react";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { EmotionRegistry } from "./emotion-registry";
import { system } from "./theme";

/**
 * 화면 전체를 감싸는 UI 설정 묶음. 바깥에서 안쪽 순서가 중요하다.
 * 1) EmotionRegistry: 스타일을 <head>로 보낸다  2) ChakraProvider: 디자인 토큰(system)을 내려 준다
 * 3) ThemeProvider(next-themes): 어두운·밝은 화면을 <html class="dark">로 바꾼다. 기본은 어두운 화면.
 *    disableTransitionOnChange: 테마를 바꾸는 순간 모든 요소의 색 전환이 한꺼번에 도는 것을 막는다.
 */
export function UiProvider({ children }: { children: ReactNode }) {
  return (
    <EmotionRegistry>
      <ChakraProvider value={system}>
        <ThemeProvider attribute="class" defaultTheme="dark" disableTransitionOnChange>
          {children}
        </ThemeProvider>
      </ChakraProvider>
    </EmotionRegistry>
  );
}
