/**
 * 정적 데모용 언어 바꾸기(빌드가 set-locale.ts 대신 고른다).
 * 정적 데모는 쿠키를 읽을 서버가 없어서 한국어판(`/`)과 영어판(`/en`)을 따로 내보내 두고, 언어를 바꾸면 그쪽 주소로 옮긴다.
 */
import { type Locale, toLocale } from "@/shared/i18n";

// 영어판이 놓인 경로
export const EN_BASE_PATH = "/en";

/**
 * 지금 주소를 다른 언어판 주소로 바꾼다. 예: /shop → /en/shop, /en/shop → /shop
 */
export function localePath(pathname: string, locale: Locale): string {
  // 앞의 "/en"을 떼어 낸다. `(?=\/|$)`는 "/en 뒤가 /이거나 끝일 때만"이라 "/enjoy" 같은 주소는 건드리지 않는다.
  const bare = pathname.replace(/^\/en(?=\/|$)/, "") || "/";
  if (locale === "ko") return bare;
  return bare === "/" ? EN_BASE_PATH : `${EN_BASE_PATH}${bare}`;
}

/**
 * 다른 언어판의 같은 화면으로 옮긴다(쿼리·해시는 그대로).
 * 페이지를 새로 받으므로 끝나지 않는 Promise를 돌려준다. 그러면 버튼이 페이지가 바뀔 때까지 "기다리는 중"으로 남는다.
 */
export function setLocale(value: string): Promise<void> {
  const { pathname, search, hash } = window.location;
  window.location.assign(`${localePath(pathname, toLocale(value))}${search}${hash}`);
  return new Promise(() => {});
}
