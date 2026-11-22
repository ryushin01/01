import "server-only";
import { randomBytes } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { headers } from "next/headers";
import { isDemo } from "../config/env";
import { adminEmails, serverEnv, siteUrl, trustedOrigins } from "../config/server-env";
import { type Database, getDb, schema } from "../db";

function resolveSecret(): string {
  if (serverEnv.BETTER_AUTH_SECRET) return serverEnv.BETTER_AUTH_SECRET;
  // 비밀값이 없으면 프로세스마다 새로 만든다(데모·로컬 개발용). 서버가 다시 시작되면 로그인이 풀린다.
  if (
    process.env.NODE_ENV === "production" &&
    !isDemo &&
    process.env.NEXT_PHASE !== "phase-production-build"
  ) {
    throw new Error("BETTER_AUTH_SECRET이 필요합니다(데모 모드가 아닐 때).");
  }
  return randomBytes(32).toString("hex");
}

function createAuth(db: Database) {
  const baseURL = siteUrl();
  return betterAuth({
    appName: "01",
    baseURL,
    secret: resolveSecret(),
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
      // 데모(메모리 DB)는 서버 인스턴스가 바뀌면 세션 행이 없을 수 있어 쿠키 캐시를 길게 둔다.
      cookieCache: { enabled: true, maxAge: isDemo ? 60 * 60 * 6 : 60 * 5 },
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
  return { id, name, email, role: role === "admin" ? "admin" : "customer" };
}
