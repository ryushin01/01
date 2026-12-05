"use client";

import { Link } from "@chakra-ui/react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useSessionUser } from "@/shared/auth";
import { isDemo } from "@/shared/config";
import { safeNext } from "../model/schema";
import { AuthForm } from "./auth-form";
import { DemoLogin } from "./demo-login";

/**
 * 로그인·가입 화면 본문: (데모) 데모 입장 · 폼 · 반대 화면 링크.
 * 서버 모드는 서버가 읽은 next를 받고, 정적 데모는 마운트 뒤 주소의 ?next=를 읽으며
 * 이미 로그인했으면 그 주소로 보낸다(서버 모드는 서버가 redirect).
 */
export function AuthPanel({ mode, next: serverNext }: { mode: "login" | "signup"; next?: string }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [next, setNext] = useState(safeNext(serverNext));
  const { ready, user } = useSessionUser();
  const checked = useRef(false);
  useEffect(() => {
    if (serverNext === undefined) {
      setNext(safeNext(new URLSearchParams(window.location.search).get("next")));
    }
  }, [serverNext]);
  // 화면을 열 때 한 번만 본다(이 화면에서 로그인한 뒤의 이동은 폼·데모 입장이 정한다).
  useEffect(() => {
    if (!isDemo || !ready || checked.current) return;
    checked.current = true;
    if (user) router.replace(safeNext(new URLSearchParams(window.location.search).get("next")));
  }, [ready, user, router]);
  const other = mode === "login" ? "/signup" : "/login";
  return (
    <>
      {isDemo ? <DemoLogin next={next} /> : null}
      <AuthForm mode={mode} next={next} />
      <Link asChild color="accent.fg" textDecoration="underline">
        <NextLink href={`${other}?next=${encodeURIComponent(next)}`}>
          {mode === "login" ? t("toSignup") : t("toLogin")}
        </NextLink>
      </Link>
    </>
  );
}
