/**
 * "이 사이트의 주소가 무엇인가"를 환경 변수에서 정하는 순수 함수.
 * process.env를 직접 읽지 않고 인자로 받아, 여러 조합을 테스트하기 쉽다(origins.test.ts).
 */
// 주소를 정하는 데 쓰는 환경 변수. VERCEL_*은 Vercel이 배포마다 자동으로 넣는 호스트 이름이다(서버 모드를 Vercel에 올렸을 때).
export interface DeploymentHosts {
  BETTER_AUTH_URL?: string;
  VERCEL_PROJECT_PRODUCTION_URL?: string;
  VERCEL_URL?: string;
  VERCEL_BRANCH_URL?: string;
}

/**
 * 이 배포의 기준 주소. BETTER_AUTH_URL → Vercel 운영 주소 → Vercel 배포 주소 → localhost 순서로 먼저 있는 것.
 */
export function baseUrlFrom(env: DeploymentHosts, port = "3000"): string {
  // 끝의 "/"를 떼어 "https://a.com"으로 통일한다(뒤에 경로를 붙일 때 "//"가 되지 않게).
  if (env.BETTER_AUTH_URL) return env.BETTER_AUTH_URL.replace(/\/$/, "");
  if (env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return `http://localhost:${port}`;
}

/**
 * 로그인 요청을 받아 줄 출처 목록. 한 Vercel 프로젝트는 운영 도메인이 여러 개(별칭 포함)라
 * 기준 주소 하나만 믿으면 다른 도메인에서 "Invalid origin"(403)이 난다.
 * Set에 모았다가 배열로 바꿔 같은 주소가 두 번 들어가지 않게 한다.
 */
export function trustedOriginsFrom(env: DeploymentHosts, port = "3000"): string[] {
  const origins = new Set<string>([baseUrlFrom(env, port)]);
  for (const host of [env.VERCEL_PROJECT_PRODUCTION_URL, env.VERCEL_URL, env.VERCEL_BRANCH_URL]) {
    if (host) origins.add(`https://${host}`);
  }
  return [...origins];
}
