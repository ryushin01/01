import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { isDemo } from "../config/env";
import { LOCALE_COOKIE, toLocale } from "./config";
import { messages } from "./messages";

// 서버 모드: 주소에 언어를 넣지 않고 쿠키(NEXT_LOCALE)로 고른다. 기본은 한국어.
// 정적 데모: 쿠키를 읽을 서버가 없어 빌드마다 언어를 하나로 정한다(DEMO_LOCALE, 영어판은 /en 아래).
export default getRequestConfig(async () => {
  const locale = isDemo
    ? toLocale(process.env.DEMO_LOCALE)
    : toLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  return { locale, messages: messages[locale], timeZone: "Asia/Seoul" };
});
