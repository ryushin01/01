/**
 * 서버 전용 환경 변수. 비밀값(BETTER_AUTH_SECRET)이 여기 있다.
 */
// "server-only"를 가져오면 이 파일이 클라이언트 번들에 들어가는 순간 빌드가 실패한다(비밀값이 새지 않게 하는 안전장치).
import "server-only";
import * as z from "zod/mini";
import { baseUrlFrom, trustedOriginsFrom } from "./origins";

const serverSchema = z.object({
  // 세션을 서명하는 비밀값. 32자 이상이어야 한다.
  BETTER_AUTH_SECRET: z.optional(z.string().check(z.minLength(32))),
  // 사이트 기준 주소(메타데이터·sitemap·로그인 기준)
  BETTER_AUTH_URL: z.optional(z.url()),
  // Vercel이 자동으로 넣는 호스트 이름들(서버 모드를 Vercel에 올렸을 때)
  VERCEL_PROJECT_PRODUCTION_URL: z.optional(z.string()),
  VERCEL_URL: z.optional(z.string()),
  VERCEL_BRANCH_URL: z.optional(z.string()),
  // PGlite가 DB 파일을 둘 폴더(서버 모드)
  PGLITE_DATA_DIR: z.optional(z.string()),
  // 쉼표로 나눈 관리자 이메일. 이 이메일로 가입하면 관리자 권한을 받는다(데모가 아닐 때).
  ADMIN_EMAILS: z.optional(z.string()),
});

// safeParse가 아니라 parse다: 값이 틀리면(예: 비밀값이 32자 미만) 서버가 시작할 때 바로 오류로 알려 준다.
export const serverEnv = serverSchema.parse({
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET || undefined,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || undefined,
  VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL || undefined,
  VERCEL_URL: process.env.VERCEL_URL || undefined,
  VERCEL_BRANCH_URL: process.env.VERCEL_BRANCH_URL || undefined,
  PGLITE_DATA_DIR: process.env.PGLITE_DATA_DIR || undefined,
  ADMIN_EMAILS: process.env.ADMIN_EMAILS || undefined,
});

/**
 * 관리자 이메일 목록. 공백을 떼고 소문자로 맞춰 "Admin@a.com "도 같은 주소로 본다.
 */
export function adminEmails(): string[] {
  return (serverEnv.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * 이 배포의 기준 주소(Better Auth baseURL, 메타데이터, sitemap)
 */
export function siteUrl(): string {
  return baseUrlFrom(serverEnv, process.env.PORT ?? "3000");
}

/**
 * 로그인 요청을 받아 줄 출처(운영 별칭·배포 주소 포함)
 */
export function trustedOrigins(): string[] {
  return trustedOriginsFrom(serverEnv, process.env.PORT ?? "3000");
}
