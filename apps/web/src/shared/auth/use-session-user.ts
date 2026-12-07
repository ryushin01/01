"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { isDemo } from "../config/env";
import { useDemoDb } from "../demo";
import type { SessionUser } from "./session-user";

/**
 * 지금 로그인 사용자. 서버 모드는 서버가 읽어 넘긴 값을 그대로 쓰고,
 * 정적 데모는 브라우저 데모 세션을 읽는다(마운트 전에는 ready: false, user: null).
 */
export function useSessionUser(serverUser: SessionUser | null = null): {
  ready: boolean;
  user: SessionUser | null;
} {
  const demo = useDemoDb(isDemo);
  if (!isDemo) return { ready: true, user: serverUser };
  const found = demo.db.users.find((user) => user.id === demo.sessionUserId);
  return {
    ready: demo.ready,
    user: found ? { id: found.id, name: found.name, email: found.email, role: found.role } : null,
  };
}

/**
 * 로그인이 꼭 필요한 데모 화면: 세션을 읽은 뒤 사용자가 없으면 로그인 화면으로 보낸다.
 * 이 화면에서 로그아웃한 경우(사용자가 있다가 없어짐)는 로그아웃 버튼이 정한 곳으로 가게 두고 보내지 않는다.
 */
export function useRequiredUser(next: string): { ready: boolean; user: SessionUser | null } {
  const session = useSessionUser();
  const router = useRouter();
  const hadUser = useRef(false);
  useEffect(() => {
    // 사용자가 한 번이라도 있었는지는 이펙트 안에서 적는다(렌더 중에 ref를 바꾸면 React 규칙에 어긋난다).
    if (session.user) hadUser.current = true;
    if (!isDemo || !session.ready || session.user || hadUser.current) return;
    router.replace(`/login?next=${encodeURIComponent(next)}`);
  }, [session.ready, session.user, next, router]);
  return session;
}
