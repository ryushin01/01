/** Vercel 시스템 환경 변수(호스트 이름) */
export interface DeploymentHosts {
  BETTER_AUTH_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
  VERCEL_URL?: string;
  VERCEL_BRANCH_URL?: string;
}

/**
 * 이 배포의 기준 주소. BETTER_AUTH_URL → 운영 주소 → 배포 주소 → localhost 순서
 */
export function baseUrlFrom(env: DeploymentHosts, port = "3000"): string {
  if (env.BETTER_AUTH_URL) return env.BETTER_AUTH_URL.replace(/\/$/, "");
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return `http://localhost:${port}`;
}

/**
 * 로그인 요청을 받아 줄 출처 목록. 한 Vercel 프로젝트는 운영 도메인이 여러 개(별칭 포함)라
 * 기준 주소 하나만 믿으면 다른 도메인에서 "Invalid origin"(403)이 난다.
 */
export function trustedOriginsFrom(env: DeploymentHosts, port = "3000"): string[] {
  const origins = new Set<string>([baseUrlFrom(env, port)]);
  for (const host of [env.VERCEL_PROJECT_PRODUCTION_URL, env.VERCEL_URL, env.VERCEL_BRANCH_URL]) {
    if (host) origins.add(`https://${host}`);
  }
  return [...origins];
}
