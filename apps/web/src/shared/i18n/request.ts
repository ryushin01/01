/**
 * next-intl이 요청마다(정적 데모는 빌드 때) "어떤 언어의 문구를 쓸지" 물어 보는 파일.
 * next.config.ts의 createNextIntlPlugin이 이 파일 경로를 가리킨다.
 */
import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { isDemo } from "../config/env";
import { LOCALE_COOKIE, toLocale } from "./config";
import { messages } from "./messages";

// 서버 모드: 주소에 언어를 넣지 않고 쿠키(NEXT_LOCALE)로 고른다. 기본은 한국어.
// 정적 데모: 쿠키를 읽을 서버가 없어 빌드마다 언어를 하나로 정한다(DEMO_LOCALE). 영어판은 /en 아래에 따로 내보낸다.
export default getRequestConfig(async () => {
  const locale = isDemo
    ? toLocale(process.env.DEMO_LOCALE)
    : toLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  // 시간대를 고정해 서버(UTC일 수 있음)와 브라우저가 날짜를 같게 그린다.
  return { locale, messages: messages[locale], timeZone: "Asia/Seoul" };
});
