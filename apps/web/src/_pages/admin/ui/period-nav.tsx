/**
 * 집계 기간 고르기(7·30·90일). 링크로 주소의 `?days=`만 바꾼다(카테고리 정렬과 같은 방식).
 */
import { Box, HStack, Link } from "@chakra-ui/react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { PERIODS, type Period } from "../model/period";

export function PeriodNav({ path, days }: { path: string; days: Period }) {
  const t = useTranslations("admin");
  return (
    <Box as="nav" aria-label={t("period")}>
      <HStack as="ul" listStyleType="none" gap="2" wrap="wrap">
        {PERIODS.map((value) => (
          <li key={value}>
            <Link
              asChild
              display="inline-flex"
              alignItems="center"
              minH="10"
              px="4"
              rounded="full"
              borderWidth="1px"
              borderColor={days === value ? "accent.solid" : "border"}
              bg="bg.panel"
              color={days === value ? "accent.fg" : "fg"}
              fontSize="sm"
            >
              {/* 기본값(30일)은 주소를 짧게 둔다. */}
              <NextLink
                href={value === 30 ? path : `${path}?days=${value}`}
                aria-current={days === value ? "true" : undefined}
              >
                {t("days", { days: value })}
              </NextLink>
            </Link>
          </li>
        ))}
      </HStack>
    </Box>
  );
}
