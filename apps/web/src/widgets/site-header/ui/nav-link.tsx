"use client";

import { Link } from "@chakra-ui/react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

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
      <NextLink href={href} aria-current={active ? "page" : undefined}>
        {children}
      </NextLink>
    </Link>
  );
}
