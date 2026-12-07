import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";
import { type Palette, THEME_PALETTES } from "./theme-palettes";

/** 색 이름 → Chakra가 만드는 CSS 변수 이름(점은 이스케이프) */
function cssVars(palette: Partial<Palette>): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [key, value] of Object.entries(palette)) {
    vars[`--chakra-colors-${key.replace(".", "\\.")}`] = value;
  }
  return vars;
}

/** 화면별 테마(이벤트·메인)가 기본(쇼핑몰) 색 변수를 덮어쓴다 */
const themeOverrides = Object.fromEntries(
  Object.entries(THEME_PALETTES).flatMap(([name, palette]) => [
    [`.dark [data-theme="${name}"]`, cssVars(palette.dark)],
    [`:root:not(.dark) [data-theme="${name}"]`, cssVars(palette.light)],
  ]),
);

/**
 * 01 디자인 토큰.
 * - 기본은 쇼핑몰 테마(Window to Mars): 따뜻한 검정 바탕, 크림 글자, 화성 주황 강조.
 * - 이벤트(Astral Frontier)·메인 `/`는 theme-palettes.ts의 팔레트로 덮어쓴다.
 * - 글자 대비 4.5:1 이상은 axe(E2E)로 검사한다.
 */
const config = defineConfig({
  globalCss: {
    ...themeOverrides,
    "html, body": {
      bg: "bg",
      color: "fg",
      fontFamily: "body",
    },
    "*:focus-visible": {
      outline: "2px solid",
      outlineColor: "focusRing",
      outlineOffset: "2px",
    },
    // 사용자가 "동작 줄이기"를 켜면 CSS 애니메이션·전환을 끈다.
    "*, *::before, *::after": {
      _motionReduce: {
        animationDuration: "0.01ms !important",
        transitionDuration: "0.01ms !important",
        scrollBehavior: "auto !important",
      },
    },
    // 화면 전환(<ViewTransition>)의 움직임은 요소가 아니라 브라우저가 만든 가상 요소에 걸리므로 따로 끈다.
    "::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*)": {
      _motionReduce: { animation: "none !important" },
    },
  },
  theme: {
    tokens: {
      fonts: {
        body: { value: "var(--font-chakra), var(--font-goorm), system-ui, sans-serif" },
        heading: { value: "var(--font-chakra), var(--font-goorm), system-ui, sans-serif" },
        mono: { value: "ui-monospace, SFMono-Regular, Menlo, monospace" },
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

export const system = createSystem(defaultConfig, config);
