import { Box, Flex, HStack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { getTranslations } from "next-intl/server";
import { LocaleSwitch, ThemeToggle } from "@/features/preferences";
import { SignOutButton } from "@/features/sign-in";
import type { SessionUser } from "@/shared/auth/index.server";
import { Logo } from "@/shared/ui";
import { CartLink } from "./cart-link";
import { NavLink } from "./nav-link";

/** 머리글: 왼쪽 로고, 오른쪽 둥근 테두리 메뉴와 주황 장바구니(windowtomars의 머리글 구성) */
export async function SiteHeader({ user }: { user: SessionUser | null }) {
  const t = await getTranslations("common");
  const ta = await getTranslations("auth");
  return (
    <Box
      as="header"
      position="sticky"
      top="0"
      zIndex="sticky"
      bg="bg/85"
      backdropFilter="blur(12px)"
      borderBottomWidth="1px"
      borderColor="border"
    >
      <Flex
        maxW="7xl"
        mx="auto"
        px={{ base: "4", md: "8" }}
        py="3"
        align="center"
        gap="4"
        wrap="wrap"
      >
        <NextLink href="/" aria-label={t("nav.home")}>
          <Logo withText={false} size={36} />
        </NextLink>
        <Box
          as="nav"
          aria-label={t("nav.label")}
          flex="1"
          overflowX="auto"
          order={{ base: 3, lg: 0 }}
          flexBasis={{ base: "100%", lg: "auto" }}
        >
          <HStack
            as="ul"
            listStyleType="none"
            gap="2"
            justify={{ base: "flex-start", lg: "flex-end" }}
            minW="max-content"
            py="1"
          >
            <li>
              <NavLink href="/shop">{t("nav.shop")}</NavLink>
            </li>
            <li>
              <NavLink href="/event">{t("nav.event")}</NavLink>
            </li>
            <li>
              <NavLink href="/recommend">{t("nav.recommend")}</NavLink>
            </li>
            <li>
              <NavLink href="/consult">{t("nav.consult")}</NavLink>
            </li>
            {user ? (
              <li>
                <NavLink href="/orders">{t("nav.orders")}</NavLink>
              </li>
            ) : null}
            {user?.role === "admin" ? (
              <li>
                <NavLink href="/admin">{t("nav.admin")}</NavLink>
              </li>
            ) : null}
            <li>
              <CartLink />
            </li>
          </HStack>
        </Box>
        <HStack gap="1" ml="auto">
          {user ? (
            <>
              <Text fontSize="sm" color="fg.muted" display={{ base: "none", md: "block" }}>
                {ta("signedInAs", { name: user.name })}
              </Text>
              <SignOutButton />
            </>
          ) : (
            <NavLink href="/login" plain>
              {t("nav.login")}
            </NavLink>
          )}
          <LocaleSwitch />
          <ThemeToggle />
        </HStack>
      </Flex>
    </Box>
  );
}
