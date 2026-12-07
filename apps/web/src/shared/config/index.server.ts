/**
 * shared/config의 서버 전용 공개 API. 서버 환경 변수를 읽으므로 클라이언트 컴포넌트에서 가져오면 빌드가 실패한다("server-only").
 */
export { siteUrl, trustedOrigins } from "./server-env";
