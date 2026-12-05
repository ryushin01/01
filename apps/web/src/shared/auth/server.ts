import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { isDemo } from "../config/env";
import { adminEmails, serverEnv, siteUrl, trustedOrigins } from "../config/server-env";
import { type Database, getDb, schema } from "../db";
import { resolveAuthSecret } from "./secret";
import type { SessionUser } from "./session-user";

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

export type { SessionUser };

/** 지금 요청의 로그인 사용자. 없으면 null */
export async function currentUser(): Promise<SessionUser | null> {
  const auth = await getAuth();
  const result = await auth.api.getSession({ headers: await headers() });
  if (!result) return null;
  const { id, name, email, role } = result.user;
  return { id, name, email, role: role === "admin" ? "admin" : "customer" };
}
