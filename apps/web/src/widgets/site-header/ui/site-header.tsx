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

// 묶음마다 까는 흰 판
const PLATE = {
  h: "44px",
  bg: "bg.panel",
  rounded: "lg",
  shadow: "xs",
  pointerEvents: "auto",
} as const;

/**
 * 머리글: 왼쪽 로고, 가운데 메뉴, 오른쪽 계정·언어·테마.
 * 서버 컴포넌트지만 눌러야 하는 조각(메뉴 링크, 장바구니, 계정, 언어, 테마)은 클라이언트 컴포넌트다.
 */
export async function SiteHeader({ user }: { user: SessionUser | null }) {
  const t = await getTranslations("common");
  return (
    // 사진 위에 떠 있는 머리글: 띠를 깔지 않고 묶음마다 흰 판을 둔다. 빈 곳은 아래 화면이 눌린다(pointerEvents).
    <Box as="header" position="sticky" top="0" zIndex="sticky" pointerEvents="none">
      <Flex
        h="var(--header-height)"
        px={{ base: "3", md: "5" }}
        align="center"
        alignContent="center"
        columnGap="2"
        rowGap="1.5"
        wrap="wrap"
      >
        {/* 로고는 그림뿐이라 링크에 aria-label로 이름을 준다. */}
        <Flex asChild {...PLATE} px="1.5" align="center">
          <NextLink href="/" aria-label={t("nav.home")}>
            <Logo size={32} />
          </NextLink>
        </Flex>
        {/* 좁은 화면에서는 메뉴를 다음 줄로 내리고(order·flexBasis 100%) 넘치면 가로로 스크롤한다. */}
        <Box
          as="nav"
          aria-label={t("nav.label")}
          {...PLATE}
          px="1"
          maxW="100%"
          overflowX="auto"
          // 메뉴 안의 숨은 글자가 화면 밖에 놓여 페이지가 가로로 밀리지 않게 한다.
          position="relative"
          order={{ base: 3, lg: 0 }}
        >
          {/* 메뉴는 목록(ul > li)으로 적어 스크린 리더가 "항목 6개"처럼 알려 준다. */}
          <HStack as="ul" listStyleType="none" gap="1" minW="max-content" h="full">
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
        <HStack gap="0.5" ml="auto" {...PLATE} px="1">
          {/* 검색·찜 목록으로 가는 아이콘 링크. 글자가 없으므로 aria-label이 링크 이름이다. */}
          <IconButton asChild variant="ghost" size="sm" color="fg">
            <NextLink href="/shop/search" aria-label={t("nav.search")}>
              <LuSearch aria-hidden="true" />
            </NextLink>
          </IconButton>
          <IconButton asChild variant="ghost" size="sm" color="fg">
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
