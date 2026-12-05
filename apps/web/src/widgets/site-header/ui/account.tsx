"use client";

import { Text } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { SignOutButton } from "@/features/sign-in";
import { type SessionUser, useSessionUser } from "@/shared/auth";
import { NavLink } from "./nav-link";

/**
 * 로그인에 따라 바뀌는 머리글 부분. 서버 모드는 서버가 읽은 사용자를, 정적 데모는 브라우저 데모 세션을 쓴다
 * (데모는 마운트 전까지 로그아웃 상태로 그려 정적 HTML과 첫 렌더가 같다).
 */
export function UserNavItems({ user: serverUser }: { user: SessionUser | null }) {
  const t = useTranslations("common.nav");
  const { user } = useSessionUser(serverUser);
  return (
    <>
      {user ? (
        <li>
          <NavLink href="/orders">{t("orders")}</NavLink>
        </li>
      ) : null}
      {user?.role === "admin" ? (
        <li>
          <NavLink href="/admin">{t("admin")}</NavLink>
        </li>
      ) : null}
    </>
  );
}

export function AccountActions({ user: serverUser }: { user: SessionUser | null }) {
  const t = useTranslations("common.nav");
  const ta = useTranslations("auth");
  const { user } = useSessionUser(serverUser);
  if (!user) {
    return (
      <NavLink href="/login" plain>
        {t("login")}
      </NavLink>
    );
  }
  return (
    <>
      <Text fontSize="sm" color="fg.muted" display={{ base: "none", md: "block" }}>
        {ta("signedInAs", { name: user.name })}
      </Text>
      <SignOutButton />
    </>
  );
}
