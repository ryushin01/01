"use client";

import { Button } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { authClient } from "@/shared/auth";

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
