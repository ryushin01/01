import { Box, Heading, HStack, Link, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { currentUser } from "@/shared/auth/index.server";
import { isDemo } from "@/shared/config";

/** 관리 화면 공통 틀: 관리자 확인 · 하위 메뉴 */
export async function AdminShell({
  current,
  children,
}: {
  current: "dashboard" | "orders" | "products";
  children: ReactNode;
}) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/admin");
  const t = await getTranslations("admin");
  if (user.role !== "admin") {
    return (
      <Stack maxW="3xl" mx="auto" px="4" py="16">
        <Heading as="h1" size="2xl">
          {t("title")}
        </Heading>
        <Text role="alert">{t("denied")}</Text>
      </Stack>
    );
  }
  const items = [
    { key: "dashboard", href: "/admin" },
    { key: "orders", href: "/admin/orders" },
    { key: "products", href: "/admin/products" },
  ] as const;
  return (
    <Stack maxW="7xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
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
