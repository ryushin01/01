import { Box, Flex, HStack, IconButton } from "@chakra-ui/react";
import NextLink from "next/link";
import { getTranslations } from "next-intl/server";
import { LuHeart, LuSearch } from "react-icons/lu";
import { LocaleSwitch, ThemeToggle } from "@/features/preferences";
import type { SessionUser } from "@/shared/auth";
import { Logo } from "@/shared/ui";
import { AccountActions, UserNavItems } from "./account";
import { CartLink } from "./cart-link";
import { NavLink } from "./nav-link";

/**
 * 머리글: 왼쪽 로고, 가운데 메뉴, 오른쪽 계정·언어·테마.
 * 서버 컴포넌트지만 눌러야 하는 조각(메뉴 링크, 장바구니, 계정, 언어, 테마)은 클라이언트 컴포넌트다.
 */
export async function SiteHeader({ user }: { user: SessionUser | null }) {
  const t = await getTranslations("common");
  return (
    // sticky: 스크롤해도 화면 위에 붙어 있다. bg="bg/85" + blur: 바탕색 85% 불투명에 뒤를 흐리게 비춘다.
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
        {/* 로고는 그림뿐이라 링크에 aria-label로 이름을 준다. */}
        <NextLink href="/" aria-label={t("nav.home")}>
          <Logo size={36} />
        </NextLink>
        {/* 좁은 화면에서는 메뉴를 다음 줄로 내리고(order·flexBasis 100%) 넘치면 가로로 스크롤한다. */}
        <Box
          as="nav"
          aria-label={t("nav.label")}
          flex="1"
          overflowX="auto"
          order={{ base: 3, lg: 0 }}
          flexBasis={{ base: "100%", lg: "auto" }}
        >
          {/* 메뉴는 목록(ul > li)으로 적어 스크린 리더가 "항목 6개"처럼 알려 준다. */}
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
            <UserNavItems user={user} />
            <li>
              <CartLink />
            </li>
          </HStack>
        </Box>
        <HStack gap="1" ml="auto">
          {/* 검색·찜 목록으로 가는 아이콘 링크. 글자가 없으므로 aria-label이 링크 이름이다. */}
          <IconButton asChild variant="ghost" size="sm">
            <NextLink href="/shop/search" aria-label={t("nav.search")}>
              <LuSearch aria-hidden="true" />
            </NextLink>
          </IconButton>
          <IconButton asChild variant="ghost" size="sm">
            <NextLink href="/shop/wishlist" aria-label={t("nav.wishlist")}>
              <LuHeart aria-hidden="true" />
            </NextLink>
          </IconButton>
          <AccountActions user={user} />
          <LocaleSwitch />
          <ThemeToggle />
        </HStack>
      </Flex>
    </Box>
  );
}
