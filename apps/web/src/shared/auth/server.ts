import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { isDemo } from "../config/env";
import { adminEmails, serverEnv, siteUrl, trustedOrigins } from "../config/server-env";
import { type Database, getDb, schema } from "../db";
import { ensureUserRow } from "./ensure-user";
import { resolveAuthSecret } from "./secret";

function createAuth(db: Database) {
  const baseURL = siteUrl();
  return betterAuth({
    appName: "01",
    baseURL,
    secret: resolveAuthSecret({
      envSecret: serverEnv.BETTER_AUTH_SECRET,
      demo: isDemo,
      production: process.env.NODE_ENV === "production",
      building: process.env.NEXT_PHASE === "phase-production-build",
    }),
    trustedOrigins: trustedOrigins(),
    database: drizzleAdapter(db, { provider: "pg", schema }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      autoSignIn: true,
    },
    user: {
      additionalFields: {
        role: { type: "string", required: false, defaultValue: "customer", input: false },
      },
    },
    session: {
      // 데모(메모리 DB)는 서버 인스턴스마다 세션 행이 따로라, 같은 서명 키(DEMO_SESSION_SECRET)로 서명한
      // 쿠키 캐시를 길게 두어 어느 인스턴스에서도 로그인이 유지되게 한다.
      cookieCache: { enabled: true, maxAge: isDemo ? 60 * 60 * 24 : 60 * 5 },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (data) => {
            const role = adminEmails().includes(data.email.toLowerCase()) ? "admin" : "customer";
            return { data: { ...data, role } };
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as typeof globalThis & { __zeroOneAuth?: Promise<Auth> };

export function getAuth(): Promise<Auth> {
  if (!globalForAuth.__zeroOneAuth) {
    globalForAuth.__zeroOneAuth = getDb().then(createAuth);
  }
  return globalForAuth.__zeroOneAuth;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin";
}

/** 지금 요청의 로그인 사용자. 없으면 null */
export async function currentUser(): Promise<SessionUser | null> {
  const auth = await getAuth();
  const result = await auth.api.getSession({ headers: await headers() });
  if (!result) return null;
  const { id, name, email, role } = result.user;
  const user: SessionUser = { id, name, email, role: role === "admin" ? "admin" : "customer" };
  // 데모는 인스턴스마다 DB가 따로라, 쿠키로 알게 된 사용자를 이 인스턴스 DB에도 채워 둔다(주문·결제가 참조).
  if (isDemo) await ensureUserRow(await getDb(), user);
  return user;
}
