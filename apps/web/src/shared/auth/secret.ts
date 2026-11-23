import { createHash, randomBytes } from "node:crypto";

/**
 * 공개 데모 전용 세션 서명 키. 코드에 공개된 값이며 비밀이 아니다(데모 계정 비밀번호도 코드에 공개돼 있다).
 * 서버리스 인스턴스마다 새 키를 만들면 한 인스턴스가 낸 세션 쿠키를 다른 인스턴스가 못 읽어 로그인이 풀리므로,
 * 데모 모드에서 BETTER_AUTH_SECRET이 없을 때만 모든 인스턴스가 이 값을 같이 쓴다.
 */
export const DEMO_SESSION_SECRET = createHash("sha256")
  .update("01-shop public demo session secret v1")
  .digest("hex");

export interface SecretInput {
  envSecret: string | undefined;
  demo: boolean;
  production: boolean;
  building: boolean;
}

export function resolveAuthSecret({ envSecret, demo, production, building }: SecretInput): string {
  if (envSecret) return envSecret;
  if (demo) return DEMO_SESSION_SECRET;
  if (production && !building) {
    throw new Error("BETTER_AUTH_SECRET이 필요합니다(데모 모드가 아닐 때).");
  }
  // 데모가 아닌 로컬 개발: 프로세스마다 새로 만든다. 서버가 다시 시작되면 로그인이 풀린다.
  return randomBytes(32).toString("hex");
}
