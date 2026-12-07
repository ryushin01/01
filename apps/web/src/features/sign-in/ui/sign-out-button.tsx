"use client";

import { Button } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { authClient } from "@/shared/auth";

/**
 * 로그아웃 버튼. 로그아웃한 뒤 쇼핑몰로 보내고, 서버 모드는 refresh로 머리글을 "로그아웃 상태"로 다시 받는다.
 */
export function SignOutButton() {
  const t = useTranslations("common.nav");
  const router = useRouter();
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={async () => {
        await authClient.signOut();
        router.push("/shop");
        router.refresh();
      }}
    >
      {t("logout")}
    </Button>
  );
}
