/**
 * 화면별 테마 팔레트. 기본(쇼핑몰 `shop`)은 theme.ts의 기본 토큰이고,
 * 여기에는 그 위에 덮어쓸 이벤트·메인(`/`, 이름은 `intro`) 팔레트를 둔다.
 * 글자 대비 4.5:1 이상은 axe(E2E)로 검사한다.
 */
export type ThemeName = "intro" | "event" | "shop";

// 덮어쓸 수 있는 색 이름(theme.ts의 시맨틱 토큰과 같은 이름)
export type PaletteKey =
  | "bg"
  | "bg.panel"
  | "bg.muted"
  | "fg"
  | "fg.muted"
  | "border"
  | "accent.solid"
  | "accent.contrast"
  | "accent.fg"
  | "accent.muted"
  | "focusRing";

// 색 이름 → 색 값. Record<키, 값>은 "이 키를 모두 가진 객체"다.
export type Palette = Record<PaletteKey, string>;

interface ThemePalette {
  dark: Palette;
  // 밝은 화면에서는 바뀐 강조색만 덮어쓴다(Partial = 일부 키만 있어도 됨). 나머지는 기본 밝은 토큰.
  light: Partial<Palette>;
}

// shop은 기본이라 뺀다(Exclude).
export const THEME_PALETTES: Record<Exclude<ThemeName, "shop">, ThemePalette> = {
  // 이벤트(Astral Frontier): 숯빛 회흑색 바탕, 장밋빛 회갈색 글자, 금색 강조
  event: {
    dark: {
      bg: "#0b0c0f",
      "bg.panel": "#12141a",
      "bg.muted": "#1a1c22",
      fg: "#c9b0a5",
      "fg.muted": "#8f7e77",
      border: "#2c2b2e",
      "accent.solid": "#e2aa43",
      "accent.contrast": "#0b0c0f",
      "accent.fg": "#e2aa43",
      "accent.muted": "#2a2214",
      focusRing: "#e2aa43",
    },
    light: {
      "accent.solid": "#8a5a0a",
      "accent.fg": "#7a4f08",
      "accent.muted": "#f3e4c8",
      focusRing: "#8a5a0a",
    },
  },
  // 메인 `/`(이름은 옛 인트로 때부터 intro): 순수 검정, 흰 글자, 회색 보조, 파랑 강조
  intro: {
    dark: {
      bg: "#000000",
      "bg.panel": "#161717",
      "bg.muted": "#202124",
      fg: "#ffffff",
      "fg.muted": "#9aa0a6",
      border: "#3c4043",
      "accent.solid": "#4285f4",
      "accent.contrast": "#000000",
      "accent.fg": "#8ab4f8",
      "accent.muted": "#1c2433",
      focusRing: "#8ab4f8",
    },
    light: {
      "accent.solid": "#1a73e8",
      "accent.fg": "#1558b0",
      "accent.muted": "#dbe7fb",
      focusRing: "#1a73e8",
    },
  },
};

/**
 * 경로에 맞는 테마. 메인 `/`, 이벤트 `/event…`, 그 밖은 쇼핑몰.
 * "/event"로 시작하는지만 보면 "/events" 같은 다른 주소도 걸리므로 "/event" 자체이거나 "/event/"로 시작하는지 본다.
 */
export function themeForPath(pathname: string): ThemeName {
  if (pathname === "/") return "intro";
  if (pathname === "/event" || pathname.startsWith("/event/")) return "event";
  return "shop";
}
