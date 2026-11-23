// happy-dom(테스트 전역)은 Set-Cookie 응답 헤더를 숨기므로, 이 스크립트는 전역 없이 따로 돌려 JSON을 출력한다.
import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { DEMO_SESSION_SECRET } from "./secret";

/** 서버리스 인스턴스를 흉내 낸다: 메모리 DB가 따로이고 서명 키만 같거나 다르다. */
function instance(secret: string) {
  return betterAuth({
    baseURL: "http://localhost:3000",
    secret,
    database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
    emailAndPassword: { enabled: true, minPasswordLength: 8, autoSignIn: true },
    session: { cookieCache: { enabled: true, maxAge: 60 * 60 } },
  });
}

const request = (path: string, body?: unknown, cookie?: string) =>
  new Request(`http://localhost:3000/api/auth/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
      ...(cookie ? { cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

async function sessionEmail(from: string, to: string): Promise<string | null> {
  const a = instance(from);
  const credentials = { email: "guest@example.com", password: "guest-password-1" };
  await a.handler(request("sign-up/email", { name: "손님", ...credentials }));
  const signIn = await a.handler(request("sign-in/email", credentials));
  const cookie = signIn.headers
    .getSetCookie()
    .map((line) => line.split(";")[0])
    .join("; ");
  const response = await instance(to).handler(request("get-session", undefined, cookie));
  const result = (await response.json()) as { user?: { email?: string } } | null;
  return result?.user?.email ?? null;
}

console.log(
  JSON.stringify({
    sameKey: await sessionEmail(DEMO_SESSION_SECRET, DEMO_SESSION_SECRET),
    differentKey: await sessionEmail("a".repeat(40), "b".repeat(40)),
  }),
);
