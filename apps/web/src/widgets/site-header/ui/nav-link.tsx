"use client";

import { Link } from "@chakra-ui/react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * 머리글 메뉴 링크. 지금 화면이면 강조색으로 바뀌고 aria-current="page"가 붙는다.
 * plain: 테두리 없는 모양(로그인 링크)
 */
export function NavLink({
  href,
  children,
  plain = false,
}: {
  href: string;
  children: ReactNode;
  plain?: boolean;
}) {
  const pathname = usePathname();
  // "/shop"과 그 아래("/shop/category/…")를 모두 지금 메뉴로 본다. "/shopping" 같은 주소가 걸리지 않게 "/"를 붙여 비교한다.
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      asChild
      display="inline-flex"
      alignItems="center"
      minH="10"
      px="4"
      rounded="full"
      borderWidth={plain ? "0" : "1px"}
      borderColor={active ? "accent.solid" : "border"}
      fontSize="sm"
      fontWeight="700"
      letterSpacing="0.06em"
      textTransform="uppercase"
      color={active ? "accent.fg" : "fg"}
      _hover={{ borderColor: "accent.solid", textDecoration: "none" }}
    >
      {/* aria-current="page": 스크린 리더에 "지금 보고 있는 화면"이라고 알린다. */}
      <NextLink href={href} aria-current={active ? "page" : undefined}>
        {children}
      </NextLink>
    </Link>
  );
}
