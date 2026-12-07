"use server";

/**
 * 언어를 바꾸는 Server Action(서버 모드).
 * 파일 맨 위의 "use server"는 "이 파일의 함수는 서버에서만 실행된다"는 표시다. 브라우저에서 부르면
 * Next가 대신 서버로 요청을 보내 준다. 쿠키를 쓰는 일은 서버에서만 할 수 있어 이렇게 한다.
 * 정적 데모 빌드는 이 파일 대신 set-locale.demo.ts를 고른다.
 */
import { cookies } from "next/headers";
import { LOCALE_COOKIE, toLocale } from "@/shared/i18n";

export async function setLocale(value: string): Promise<void> {
  // 고른 언어를 쿠키에 1년 동안 적는다. 잘못된 값은 toLocale이 한국어로 바꾼다.
  // sameSite: "lax" — 다른 사이트가 보낸 요청에는 이 쿠키를 싣지 않는다(기본적인 CSRF 방어).
  (await cookies()).set(LOCALE_COOKIE, toLocale(value), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
