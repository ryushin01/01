import { Heading, Link, Stack } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { AuthForm, DemoLogin, safeNext } from "@/features/sign-in";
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
  const next = safeNext((await searchParams).next);
  if (await currentUser()) redirect(next);
  const t = await getTranslations("auth");
  const other = "/login";
  return (
    <Stack maxW="md" mx="auto" px="4" py="12" gap="6">
      <Heading as="h1" size="2xl" fontWeight="600">
        {t("signupTitle")}
      </Heading>
      {isDemo ? <DemoLogin next={next} /> : null}
      <AuthForm mode="signup" next={next} />
      <Link asChild color="accent.fg" textDecoration="underline">
        <NextLink href={`${other}?next=${encodeURIComponent(next)}`}>{t("toLogin")}</NextLink>
      </Link>
    </Stack>
  );
}
