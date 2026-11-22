import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("email"),
  password: z.string().min(8, "password").max(128, "password"),
});
export type LoginValues = z.infer<typeof loginSchema>;

export const signupSchema = loginSchema.extend({
  name: z.string().trim().min(2, "name").max(30, "name"),
});
export type SignupValues = z.infer<typeof signupSchema>;

/** 로그인 뒤 돌아갈 주소. 같은 사이트 안의 경로만 받는다(열린 리디렉션 막기). */
export function safeNext(value: string | null | undefined, fallback = "/shop"): string {
  if (!value?.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
