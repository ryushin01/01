/**
 * Chakra UI 3의 디자인 시스템 설정. 색·글꼴 같은 "디자인 토큰"과 전역 CSS를 정한다.
 * 컴포넌트는 `bg="bg.panel"`·`color="fg.muted"`처럼 뜻으로 이름 붙인 시맨틱 토큰을 쓴다.
 * 그래야 어두운·밝은 화면이나 화면별 테마가 바뀌어도 컴포넌트 코드를 고치지 않는다.
 * 주의: createSystem의 결과는 클라이언트 참조라 서버 컴포넌트에서 이 파일을 가져오면 실패한다.
 */

import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";
import { isDemo } from "@/shared/config";
import { type Palette, THEME_PALETTES } from "./theme-palettes";

/**
 * 색 이름 → Chakra가 만드는 CSS 변수 이름. 예: "bg.panel" → "--chakra-colors-bg\.panel"(점은 CSS에서 이스케이프해야 한다)
 */
function cssVars(palette: Partial<Palette>): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [key, value] of Object.entries(palette)) {
    vars[`--chakra-colors-${key.replace(".", "\\.")}`] = value;
  }
  return vars;
}

// 화면별 테마(이벤트·메인)가 기본(쇼핑몰) 색 변수를 덮어쓰는 CSS 규칙을 만든다.
// 결과 예: `.dark [data-theme="event"] { --chakra-colors-bg: #0b0c0f; … }`
const themeOverrides = Object.fromEntries(
  Object.entries(THEME_PALETTES).flatMap(([name, palette]) => [
    [`.dark [data-theme="${name}"]`, cssVars(palette.dark)],
    [`:root:not(.dark) [data-theme="${name}"]`, cssVars(palette.light)],
  ]),
);

// 01 디자인 토큰.
// - 기본은 쇼핑몰 테마: 크림색 바탕, 검정 글자, 붉은 바늘색 강조.
// - 이벤트(Astral Frontier)·메인 `/`는 theme-palettes.ts의 팔레트로 덮어쓴다.
const config = defineConfig({
  globalCss: {
    ...themeOverrides,
    // 머리글 높이(좁은 화면에서는 메뉴가 둘째 줄로 내려감). 사진 벽이 머리글 아래까지 깔리는 데 쓴다.
    ":root": {
      "--header-height": { base: "112px", lg: "68px" },
      // 공개 데모 안내 띠의 높이(데모가 아니면 띠가 없음)
      "--demo-height": isDemo ? { base: "80px", md: "40px" } : "0px",
    },
    // CSS 모듈에서 쓰는 색(테마 토큰의 변수 이름에는 점이 있어 그대로 쓰기 어렵다)
    "[data-theme]": {
      "--color-soft": "{colors.fg.muted}",
      "--color-panel": "{colors.bg.panel}",
      "--color-panel-muted": "{colors.bg.muted}",
    },
    // 문서 기본 색과 글꼴
    "html, body": {
      bg: "bg",
      color: "fg",
      fontFamily: "body",
    },
    // 키보드 초점 표시. :focus-visible은 키보드로 초점이 왔을 때만 맞으므로 마우스 클릭에는 외곽선이 생기지 않는다.
    "*:focus-visible": {
      outline: "2px solid",
      outlineColor: "focusRing",
      outlineOffset: "2px",
    },
    // 사용자가 "동작 줄이기"를 켜면 CSS 애니메이션·전환을 사실상 끈다(0이 아니라 0.01ms라 끝남 이벤트는 그대로 난다).
    "*, *::before, *::after": {
      _motionReduce: {
        animationDuration: "0.01ms !important",
        transitionDuration: "0.01ms !important",
        scrollBehavior: "auto !important",
      },
    },
    // 화면 전환(<ViewTransition>)의 움직임은 요소가 아니라 브라우저가 만든 가상 요소에 걸려 위 규칙이 닿지 않으므로 따로 끈다.
    "::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*)": {
      _motionReduce: { animation: "none !important" },
    },
  },
  theme: {
    // 글꼴 스택: 영문은 Albert Sans, 한글은 Wanted Sans, 둘 다 없으면 시스템 글꼴
    tokens: {
      fonts: {
        body: { value: "var(--font-albert), var(--font-wanted), system-ui, sans-serif" },
        heading: { value: "var(--font-albert), var(--font-wanted), system-ui, sans-serif" },
        mono: { value: "ui-monospace, SFMono-Regular, Menlo, monospace" },
        // 원시 색(팔레트). 컴포넌트에서 직접 쓰지 말고 아래 시맨틱 토큰으로 쓴다.
      },
      colors: {
        space: {
          950: { value: "#050508" },
          900: { value: "#0b0b10" },
          800: { value: "#15151c" },
          700: { value: "#24242e" },
          600: { value: "#3a3a46" },
        },
        cream: {
          50: { value: "#faf7f2" },
          100: { value: "#f2ece2" },
          200: { value: "#e4dccd" },
          400: { value: "#b8ad9b" },
        },
        mars: {
          300: { value: "#ff9a5c" },
          400: { value: "#f07a3a" },
          500: { value: "#e0692a" },
          700: { value: "#a9461a" },
          800: { value: "#8a3812" },
        },
      },
      // 시맨틱 토큰: 쓰임새로 이름 붙인 색. `_light`·`_dark`에 화면별 값을 적는다. `{colors.mars.500}`은 위 원시 색을 가리킨다.
    },
    semanticTokens: {
      colors: {
        bg: { value: { _light: "#faf8f3", _dark: "#0e0d0c" } },
        "bg.panel": { value: { _light: "#ffffff", _dark: "#1a1817" } },
        "bg.muted": { value: { _light: "#f0ece3", _dark: "#262321" } },
        fg: { value: { _light: "#111111", _dark: "#f7f3ec" } },
        "fg.muted": { value: { _light: "#55505c", _dark: "#b3aaa1" } },
        border: { value: { _light: "#d9d2c6", _dark: "#2b2724" } },
        "accent.solid": { value: { _light: "#111111", _dark: "#f7f3ec" } },
        "accent.contrast": { value: { _light: "#ffffff", _dark: "#111111" } },
        "accent.fg": { value: { _light: "{colors.mars.800}", _dark: "{colors.mars.300}" } },
        "accent.muted": { value: { _light: "#f0e4d8", _dark: "#2b211a" } },
        focusRing: { value: { _light: "{colors.mars.700}", _dark: "{colors.mars.300}" } },
        danger: { value: { _light: "#b3261e", _dark: "#ff8a80" } },
        success: { value: { _light: "#1e6b3a", _dark: "#7fd8a0" } },
      },
    },
  },
});
// 기본 설정(defaultConfig) 위에 우리 설정을 얹어 시스템을 만든다. UiProvider가 ChakraProvider에 넘긴다.

export const system = createSystem(defaultConfig, config);
