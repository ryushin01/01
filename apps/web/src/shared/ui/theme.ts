/**
 * Chakra UI 3의 디자인 시스템 설정. 색·글꼴 같은 "디자인 토큰"과 전역 CSS를 정한다.
 * 컴포넌트는 `bg="bg.panel"`·`color="fg.muted"`처럼 뜻으로 이름 붙인 시맨틱 토큰을 쓴다.
 * 그래야 어두운·밝은 화면이나 화면별 테마가 바뀌어도 컴포넌트 코드를 고치지 않는다.
 * 주의: createSystem의 결과는 클라이언트 참조라 서버 컴포넌트에서 이 파일을 가져오면 실패한다.
 */
import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";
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
// - 기본은 쇼핑몰 테마(Window to Mars): 따뜻한 검정 바탕, 크림 글자, 화성 주황 강조.
// - 이벤트(Astral Frontier)·메인 `/`는 theme-palettes.ts의 팔레트로 덮어쓴다.
const config = defineConfig({
  globalCss: {
    ...themeOverrides,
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
    // 글꼴 스택: 영문은 Chakra Petch, 한글은 구름 산스, 둘 다 없으면 시스템 글꼴
    tokens: {
      fonts: {
        body: { value: "var(--font-chakra), var(--font-goorm), system-ui, sans-serif" },
        heading: { value: "var(--font-chakra), var(--font-goorm), system-ui, sans-serif" },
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
        bg: { value: { _light: "{colors.cream.50}", _dark: "#060505" } },
        "bg.panel": { value: { _light: "#ffffff", _dark: "#0f0d0c" } },
        "bg.muted": { value: { _light: "{colors.cream.100}", _dark: "#181513" } },
        fg: { value: { _light: "#16141a", _dark: "#f5efe9" } },
        "fg.muted": { value: { _light: "#55505c", _dark: "#b3aaa1" } },
        border: { value: { _light: "#d9d2c6", _dark: "#2b2724" } },
        "accent.solid": { value: { _light: "{colors.mars.700}", _dark: "{colors.mars.500}" } },
        "accent.contrast": { value: { _light: "#ffffff", _dark: "#0b0b10" } },
        "accent.fg": { value: { _light: "{colors.mars.800}", _dark: "{colors.mars.300}" } },
        "accent.muted": { value: { _light: "#f6dfd1", _dark: "#2a160c" } },
        focusRing: { value: { _light: "{colors.mars.700}", _dark: "{colors.mars.300}" } },
        danger: { value: { _light: "#b3261e", _dark: "#ff8a80" } },
        success: { value: { _light: "#1e6b3a", _dark: "#7fd8a0" } },
      },
    },
  },
});
// 기본 설정(defaultConfig) 위에 우리 설정을 얹어 시스템을 만든다. UiProvider가 ChakraProvider에 넘긴다.

export const system = createSystem(defaultConfig, config);
