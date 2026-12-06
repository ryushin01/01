import { Box, Heading, HStack, Link, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { isDemo } from "@/shared/config";
import { albertSans, wantedSans } from "@/shared/ui";

export const ADMIN_SECTIONS = ["dashboard", "orders", "products"] as const;
export type AdminSection = (typeof ADMIN_SECTIONS)[number];

export const ADMIN_PATHS: Record<AdminSection, string> = {
  dashboard: "/admin",
  orders: "/admin/orders",
  products: "/admin/products",
};

/** 관리자가 아닐 때 */
export function AdminDenied() {
  const t = useTranslations("admin");
  return (
    <Stack maxW="3xl" mx="auto" px="4" py="16">
      <Heading as="h1" size="2xl">
        {t("title")}
      </Heading>
      <Text role="alert">{t("denied")}</Text>
    </Stack>
  );
}

/** 관리 화면 공통 틀: 제목 · 하위 메뉴 · (데모) 데이터 안내 */
export function AdminShell({ current, children }: { current: AdminSection; children: ReactNode }) {
  const t = useTranslations("admin");
  const items = ADMIN_SECTIONS.map((key) => ({ key, href: ADMIN_PATHS[key] }));
  return (
    <Stack
      // 관리 화면만 Albert Sans(영문·숫자) + Wanted Sans(한글)를 쓴다.
      className={`${albertSans.variable} ${wantedSans.variable}`}
      css={{
        "--chakra-fonts-body":
          'var(--font-albert), var(--font-wanted), "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif',
        "--chakra-fonts-heading":
          'var(--font-albert), var(--font-wanted), "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif',
        fontFamily: "body",
      }}
      maxW="7xl"
      mx="auto"
      px={{ base: "4", md: "8" }}
      py="10"
      gap="6"
    >
      <Heading as="h1" size="3xl" fontWeight="600">
        {t("title")} · {t(`nav.${current}`)}
      </Heading>
      <Box as="nav" aria-label={t("title")}>
        <HStack as="ul" listStyleType="none" gap="2">
          {items.map((item) => (
            <li key={item.key}>
              <Link
                asChild
                display="inline-flex"
                alignItems="center"
                minH="10"
                px="4"
                rounded="full"
                borderWidth="1px"
                borderColor={current === item.key ? "accent.solid" : "border"}
                color={current === item.key ? "accent.fg" : "fg"}
              >
                <NextLink href={item.href} aria-current={current === item.key ? "page" : undefined}>
                  {t(`nav.${item.key}`)}
                </NextLink>
              </Link>
            </li>
          ))}
        </HStack>
      </Box>
      {isDemo ? (
        <Text fontSize="sm" color="fg.muted">
          {t("demoReadonly")}
        </Text>
      ) : null}
      {children}
    </Stack>
  );
}
