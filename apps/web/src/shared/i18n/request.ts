import { cookies } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { LOCALE_COOKIE, toLocale } from "./config";
import { messages } from "./messages";

// 주소에 언어를 넣지 않고 쿠키(NEXT_LOCALE)로 고른다. 기본은 한국어.
export default getRequestConfig(async () => {
  const locale = toLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  return { locale, messages: messages[locale], timeZone: "Asia/Seoul" };
});
