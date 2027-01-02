/**
 * 화면별 테마 팔레트. 기본(쇼핑몰 `shop`)은 theme.ts의 기본 토큰이고,
 * 여기에는 그 위에 덮어쓸 이벤트·메인(`/`, 이름은 `intro`) 팔레트를 둔다.
 * 글자 대비 4.5:1 이상은 axe(E2E)로 검사한다.
 */
export type ThemeName = "intro" | "event" | "admin" | "shop";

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

const EVENT: Palette = {
  bg: "#fdf6ea",
  "bg.panel": "#fffcf6",
  "bg.muted": "#f8e6d3",
  fg: "#2b100c",
  "fg.muted": "#6d4438",
  border: "#ecd3bd",
  "accent.solid": "#2b100c",
  "accent.contrast": "#fff6ea",
  "accent.fg": "#a5301b",
  "accent.muted": "#fbe0c6",
  focusRing: "#a5301b",
};

// 관리(행성 01의 관제실): 어두운 우주, 크림색 글자, 화성 주황. 1.20.0까지의 쇼핑몰 색이다.
const ADMIN: Palette = {
  bg: "#060505",
  "bg.panel": "#0f0d0c",
  "bg.muted": "#1b1714",
  fg: "#f5efe9",
  "fg.muted": "#c1b7ad",
  border: "#37302a",
  "accent.solid": "#e0692a",
  "accent.contrast": "#0b0b10",
  "accent.fg": "#ff9a5c",
  "accent.muted": "#2a160c",
  focusRing: "#ff9a5c",
};

// shop은 기본이라 뺀다(Exclude).
export const THEME_PALETTES: Record<Exclude<ThemeName, "shop">, ThemePalette> = {
  // 이벤트(불꽃): 그을린 종이 바탕, 숯빛 글자, 불빛 강조
  event: {
    dark: EVENT,
    // 불빛은 어두운 화면에서도 밝은 종이 위에 있다.
    light: EVENT,
  },
  // 밝은 화면에서도 우주는 어둡다.
  admin: { dark: ADMIN, light: ADMIN },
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
 * 경로에 맞는 테마. 메인 `/`, 이벤트 `/event…`, 관리 `/admin…`, 그 밖은 쇼핑몰.
 * "/event"로 시작하는지만 보면 "/events" 같은 다른 주소도 걸리므로 "/event" 자체이거나 "/event/"로 시작하는지 본다.
 */
export function themeForPath(pathname: string): ThemeName {
  if (pathname === "/") return "intro";
  if (pathname === "/event" || pathname.startsWith("/event/")) return "event";
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "admin";
  return "shop";
}
