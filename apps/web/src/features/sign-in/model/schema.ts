/**
 * 로그인·가입 폼의 검사 규칙. 오류 메시지 자리에 글 대신 키("email" 등)를 적어 두고, 화면이 그 키로 번역 문구를 찾는다
 * (스키마가 화면 언어를 몰라도 되게).
 */
import { z } from "zod";

// 로그인: 이메일 형식, 비밀번호 8~128자
export const loginSchema = z.object({
  email: z.email("email"),
  password: z.string().min(8, "password").max(128, "password"),
});
export type LoginValues = z.infer<typeof loginSchema>;

// 가입: 로그인 칸에 이름(2~30자)을 더한다. extend는 기존 스키마에 칸을 보탠다.
export const signupSchema = loginSchema.extend({
  name: z.string().trim().min(2, "name").max(30, "name"),
});
export type SignupValues = z.infer<typeof signupSchema>;

/**
 * 로그인 뒤 돌아갈 주소. 같은 사이트 안의 경로만 받는다.
 * `?next=https://나쁜사이트`처럼 바깥 주소를 넣어 로그인 직후 다른 사이트로 보내는 공격(열린 리디렉션)을 막는다.
 * "//a.com"과 "/\a.com"도 브라우저가 바깥 주소로 읽으므로 함께 막는다.
 */
export function safeNext(value: string | null | undefined, fallback = "/shop"): string {
  if (!value?.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  return value;
}
