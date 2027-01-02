/**
 * 관리 화면의 공통 틀과 권한 없음 화면.
 * "use client"가 없지만 훅(useTranslations)을 쓴다: next-intl의 이 훅은 서버·클라이언트 컴포넌트 양쪽에서 동작해
 * 이 파일은 서버 컴포넌트(admin-pages)와 클라이언트 컴포넌트(demo-admin) 어느 쪽에서 가져와도 된다.
 */
import { Box, Heading, HStack, Link, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { isDemo } from "@/shared/config";
import { albertSans, wantedSans } from "@/shared/ui";

// 관리 화면의 네 구역과 그 주소
export const ADMIN_SECTIONS = ["dashboard", "orders", "products", "region"] as const;
export type AdminSection = (typeof ADMIN_SECTIONS)[number];

export const ADMIN_PATHS: Record<AdminSection, string> = {
  dashboard: "/admin",
  orders: "/admin/orders",
  products: "/admin/products",
  region: "/admin/region",
};

/**
 * 관리자가 아닐 때의 안내. role="alert"로 바로 읽힌다.
 */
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

/**
 * 관리 화면 공통 틀: 어두운 우주 위의 제목 · 하위 메뉴 · (데모) 데이터 안내 · 본문(children)
 */
export function AdminShell({ current, children }: { current: AdminSection; children: ReactNode }) {
  const t = useTranslations("admin");
  const items = ADMIN_SECTIONS.map((key) => ({ key, href: ADMIN_PATHS[key] }));
  return (
    <Box
      bg="#060505"
      bgImage="radial-gradient(60rem 40rem at 15% 0, rgba(176,74,26,0.26), transparent 70%), radial-gradient(50rem 34rem at 95% 10%, rgba(80,96,170,0.2), transparent 70%)"
      minH="100dvh"
    >
      <Stack
        // 관리 화면만 Albert Sans(영문·숫자) + Wanted Sans(한글)를 쓴다.
        // className으로 두 글꼴의 CSS 변수를 이 범위에 걸고, Chakra의 글꼴 변수(--chakra-fonts-*)를 이 틀 안에서만 덮어쓴다.
        // 그래서 쇼핑몰 화면의 글꼴에는 영향이 없고, 두 글꼴 파일도 관리 화면에서만 내려받는다.
        className={`${albertSans.variable} ${wantedSans.variable}`}
        css={{
          "--chakra-fonts-body":
            'var(--font-albert), var(--font-wanted), "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif',
          "--chakra-fonts-heading":
            'var(--font-albert), var(--font-wanted), "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif',
          fontFamily: "body",
          colorScheme: "dark",
        }}
        color="fg"
        maxW="7xl"
        mx="auto"
        px={{ base: "4", md: "8" }}
        py="10"
        gap="6"
      >
        <HStack justify="space-between" align="end" gap="5" wrap="wrap">
          <Heading as="h1" size="3xl" fontWeight="500">
            {t("title")} · {t(`nav.${current}`)}
          </Heading>
          {/* 하위 메뉴. 지금 구역에는 aria-current="page"와 강조색 */}
          <Box as="nav" aria-label={t("title")}>
            <HStack as="ul" listStyleType="none" gap="2" wrap="wrap">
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
                    bg={current === item.key ? "accent.solid" : "bg.panel"}
                    color={current === item.key ? "accent.contrast" : "fg"}
                    fontWeight={current === item.key ? "700" : "500"}
                  >
                    <NextLink
                      href={item.href}
                      aria-current={current === item.key ? "page" : undefined}
                    >
                      {t(`nav.${item.key}`)}
                    </NextLink>
                  </Link>
                </li>
              ))}
            </HStack>
          </Box>
        </HStack>
        {/* 데모에서는 "바꾼 내용이 이 브라우저에만 남는다"는 안내를 보여 준다. */}
        {isDemo ? (
          <Text fontSize="sm" color="fg.muted">
            {t("demoReadonly")}
          </Text>
        ) : null}
        {children}
      </Stack>
    </Box>
  );
}
