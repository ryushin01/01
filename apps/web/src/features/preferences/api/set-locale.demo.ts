import { type Locale, toLocale } from "@/shared/i18n";

/** 영어판은 /en 아래에 따로 내보낸다(정적 데모는 쿠키를 읽을 서버가 없음). */
export const EN_BASE_PATH = "/en";

/** 지금 주소를 다른 언어판 주소로 바꾼다. 예: /shop → /en/shop, /en/shop → /shop */
export function localePath(pathname: string, locale: Locale): string {
  const bare = pathname.replace(/^\/en(?=\/|$)/, "") || "/";
  if (locale === "ko") return bare;
  return bare === "/" ? EN_BASE_PATH : `${EN_BASE_PATH}${bare}`;
}

/**
 * 정적 데모용 언어 바꾸기(빌드가 set-locale.ts 대신 고른다). 다른 언어판의 같은 화면으로 옮긴다.
 * 페이지를 새로 받으므로 끝나지 않는 약속을 돌려 버튼이 옮길 때까지 기다림 상태로 남는다.
 */
export function setLocale(value: string): Promise<void> {
  const { pathname, search, hash } = window.location;
  window.location.assign(`${localePath(pathname, toLocale(value))}${search}${hash}`);
  return new Promise(() => {});
}
