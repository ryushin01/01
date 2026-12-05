import { Heading, Stack } from "@chakra-ui/react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AuthPanel, safeNext } from "@/features/sign-in";
import { currentUser } from "@/shared/auth/index.server";
import { isDemo } from "@/shared/config";

interface Props {
  searchParams: Promise<{ next?: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");
  return { title: t("signupTitle") };
}

export async function SignupPage({ searchParams }: Props) {
  // 정적 데모는 ?next=·로그인 상태를 브라우저에서 읽는다(AuthPanel).
  let next: string | undefined;
  if (!isDemo) {
    next = safeNext((await searchParams).next);
    if (await currentUser()) redirect(next);
  }
  const t = await getTranslations("auth");
  return (
    <Stack maxW="md" mx="auto" px="4" py="12" gap="6">
      <Heading as="h1" size="2xl" fontWeight="600">
        {t("signupTitle")}
      </Heading>
      <AuthPanel mode="signup" next={next} />
    </Stack>
  );
}
