/**
 * Better Auth의 HTTP 창구(`/api/auth/*`): 가입·로그인·로그아웃·세션 조회 요청을 모두 여기서 받는다.
 * `[...all]`은 `/api/auth/` 아래 모든 경로를 한 파일이 받는다는 뜻이다(catch-all).
 * 파일 이름이 route.ts가 아니라 route.server.ts인 까닭: 정적 데모는 요청을 읽는 라우트가 있으면 빌드가 실패한다.
 * next.config.ts가 서버 모드에서만 `.server.ts`를 라우트로 치게 해 두었다(pageExtensions).
 */
import { getAuth } from "@/shared/auth/index.server";

// 인증 객체는 처음 필요할 때 만든다(getAuth). 받은 요청을 그대로 넘기면 Better Auth가 경로를 보고 처리한다.
async function handle(request: Request): Promise<Response> {
  const auth = await getAuth();
  return auth.handler(request);
}

// Next는 내보낸 이름(GET, POST)으로 HTTP 메서드를 구분한다. 두 메서드가 같은 함수를 쓴다.
export { handle as GET, handle as POST };
