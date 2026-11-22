import { createSystem, defaultConfig, defineConfig } from "@chakra-ui/react";

/**
 * 01 디자인 토큰.
 * - 바탕은 우주의 짙은 남흑색, 글자는 따뜻한 크림색, 강조는 화성 주황(windowtomars의 색감).
 * - 글자 대비 4.5:1 이상은 axe(E2E)로 검사한다.
 */
const config = defineConfig({
  globalCss: {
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
  },
  theme: {
    tokens: {
      fonts: {
        body: { value: "var(--font-maven), var(--font-elice), system-ui, sans-serif" },
        heading: { value: "var(--font-maven), var(--font-elice), system-ui, sans-serif" },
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
        bg: { value: { _light: "{colors.cream.50}", _dark: "{colors.space.950}" } },
        "bg.panel": { value: { _light: "#ffffff", _dark: "{colors.space.900}" } },
        "bg.muted": { value: { _light: "{colors.cream.100}", _dark: "{colors.space.800}" } },
        fg: { value: { _light: "#16141a", _dark: "{colors.cream.100}" } },
        "fg.muted": { value: { _light: "#55505c", _dark: "{colors.cream.400}" } },
        border: { value: { _light: "#d9d2c6", _dark: "{colors.space.700}" } },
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
