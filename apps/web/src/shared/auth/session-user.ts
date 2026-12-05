/** 화면이 쓰는 로그인 사용자(서버 세션·브라우저 데모 세션 공통) */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin";
}
