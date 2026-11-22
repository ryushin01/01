import "server-only";
import { z } from "zod";
import { baseUrlFrom, trustedOriginsFrom } from "./origins";

const serverSchema = z.object({
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  BETTER_AUTH_URL: z.url().optional(),
  VERCEL_PROJECT_PRODUCTION_URL: z.string().optional(),
  VERCEL_URL: z.string().optional(),
  VERCEL_BRANCH_URL: z.string().optional(),
  PGLITE_DATA_DIR: z.string().optional(),
  /** 쉼표로 나눈 관리자 이메일. 가입하면 관리자 권한을 받는다(데모가 아닐 때). */
  ADMIN_EMAILS: z.string().optional(),
});

export const serverEnv = serverSchema.parse({
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET || undefined,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || undefined,
  VERCEL_PROJECT_PRODUCTION_URL: process.env.VERCEL_PROJECT_PRODUCTION_URL || undefined,
  VERCEL_URL: process.env.VERCEL_URL || undefined,
  VERCEL_BRANCH_URL: process.env.VERCEL_BRANCH_URL || undefined,
  PGLITE_DATA_DIR: process.env.PGLITE_DATA_DIR || undefined,
  ADMIN_EMAILS: process.env.ADMIN_EMAILS || undefined,
});

export function adminEmails(): string[] {
  return (serverEnv.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

/** 이 배포의 기준 주소(Better Auth baseURL) */
export function siteUrl(): string {
  return baseUrlFrom(serverEnv, process.env.PORT ?? "3000");
}

/** 로그인 요청을 받아 줄 출처(운영 별칭·배포 주소 포함) */
export function trustedOrigins(): string[] {
  return trustedOriginsFrom(serverEnv, process.env.PORT ?? "3000");
}
