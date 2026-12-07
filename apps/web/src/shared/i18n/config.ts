/**
 * 다국어 설정: 지원 언어와 기본 언어.
 */
// 지원 언어. `as const`로 "ko" | "en"만 있는 타입이 된다.
export const LOCALES = ["ko", "en"] as const;
// 배열에서 타입을 뽑는 관용구: `(typeof LOCALES)[number]`는 "배열의 원소 중 하나" = "ko" | "en"
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ko";
// 서버 모드에서 고른 언어를 기억하는 쿠키 이름(next-intl의 관례)
export const LOCALE_COOKIE = "NEXT_LOCALE";

/**
 * 아무 값이나 받아 지원 언어로 바꾼다. "en"만 영어, 나머지(없음·오타)는 한국어.
 */
export function toLocale(value: string | undefined | null): Locale {
  return value === "en" ? "en" : "ko";
}
