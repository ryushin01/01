/**
 * 로그인 화면(`/login`). 폼과 데모 입장 버튼은 features/sign-in의 AuthPanel이 그린다.
 */
import { Heading, Stack } from "@chakra-ui/react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AuthPanel, safeNext } from "@/features/sign-in";
import { currentUser } from "@/shared/auth/index.server";
import { isDemo } from "@/shared/config";

interface Props {
  // `?next=`: 로그인 뒤 돌아갈 주소
  searchParams: Promise<{ next?: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("loginTitle") };
}

export async function LoginPage({ searchParams }: Props) {
  // 서버 모드: 서버가 ?next=를 읽고(바깥 주소는 safeNext가 막는다), 이미 로그인했으면 바로 그 주소로 보낸다.
  // 정적 데모: 서버가 없으므로 next를 비워 두고 AuthPanel이 브라우저에서 같은 일을 한다.
  let next: string | undefined;
  if (!isDemo) {
    next = safeNext((await searchParams).next);
    if (await currentUser()) redirect(next);
  }
  const t = await getTranslations("auth");
  return (
    <Stack maxW="md" mx="auto" px="4" py="12" gap="6">
      <Heading as="h1" size="2xl" fontWeight="600">
        {t("loginTitle")}
      </Heading>
      <AuthPanel mode="login" next={next} />
    </Stack>
  );
}
