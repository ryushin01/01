"use client";

import { Box, Button, Heading, Stack, Text } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { demoSignIn } from "../api/demo-sign-in";
import { safeNext } from "../model/schema";

/**
 * "손님으로 둘러보기"·"관리자로 둘러보기" 입장 버튼(데모 모드에서만 보인다). 가입 없이 데모 계정으로 들어간다.
 */
export function DemoLogin({ next }: { next?: string }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);
  // 입장: 데모 로그인 → 관리자는 관리 화면으로, 손님은 돌아갈 주소로
  const enter = (role: "customer" | "admin") =>
    startTransition(async () => {
      const result = await demoSignIn(role);
      if (!result.ok) {
        setFailed(true);
        return;
      }
      router.push(role === "admin" ? "/admin" : safeNext(next));
      router.refresh();
    });
  return (
    <Box borderWidth="1px" borderColor="accent.solid" rounded="xl" p="5" bg="accent.muted">
      <Heading as="h2" size="md" mb="2">
        {t("demoTitle")}
      </Heading>
      <Text fontSize="sm" mb="4">
        {t("demoHint")}
      </Text>
      <Stack direction={{ base: "column", sm: "row" }} gap="3">
        <Button
          rounded="full"
          bg="accent.solid"
          color="accent.contrast"
          disabled={pending}
          onClick={() => enter("customer")}
        >
          {t("demoCustomer")}
        </Button>
        <Button
          rounded="full"
          variant="outline"
          borderColor="accent.solid"
          disabled={pending}
          onClick={() => enter("admin")}
        >
          {t("demoAdmin")}
        </Button>
      </Stack>
      {/* 실패 안내가 들어올 자리. role="status" 상자를 미리 그려 둬야 나중에 생긴 글을 스크린 리더가 읽는다. */}
      <Box role="status" mt="2">
        {failed ? <Text color="danger">{t("errors.failed")}</Text> : null}
      </Box>
    </Box>
  );
}
