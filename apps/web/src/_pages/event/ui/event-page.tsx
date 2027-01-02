/**
 * 이벤트 화면(`/event`): 불꽃 무대(스크롤 연출) + 연출 없이도 쓸 수 있는 할인 목록.
 */
import { Box, Heading, Link, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ViewTransition } from "react";
import * as z from "zod/mini";
import { CATEGORIES, categorySummary, dealTitleTransitionName } from "@/entities/product";
import { pageMetadata } from "@/shared/seo";
import { FireStage } from "./fire-stage";
import styles from "./fire-stage.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common.nav");
  const te = await getTranslations("event");
  const tc = await getTranslations("common");
  return pageMetadata({
    title: t("event"),
    description: te("subtitle"),
    path: "/event",
    siteName: tc("brandLong"),
    locale: await getLocale(),
  });
}

export async function EventPage() {
  const t = await getTranslations("event");
  const tc = await getTranslations("categories");
  const deals = CATEGORIES.map((category) => {
    const { dealCount, maxDiscount } = categorySummary(category);
    return { category, dealCount, maxDiscount, name: tc(`${category}.name`) };
  });
  // 줄 단위로 나타나는 글은 배열로 적어 두었다.
  const lines = (key: string) => z.array(z.string()).parse(t.raw(key));
  return (
    <>
      <FireStage
        title={t("title")}
        titleLines={lines("titleLines")}
        hint={t("scrollHint")}
        words={[t("arcTop"), t("arcBottom")]}
        menu={{ open: t("menuOpen"), close: t("menuClose"), home: t("home") }}
        heads={lines("heads")}
        tails={lines("tails")}
        texts={{
          about1: lines("about1"),
          about2: lines("about2"),
          story1: lines("story1"),
          story2: lines("story2"),
          story3: lines("story3"),
          group: lines("group"),
        }}
        deals={deals.map(({ category, dealCount, maxDiscount, name }) => ({
          category,
          name,
          offer: t("upTo", { max: maxDiscount }),
          count: t("dealCount", { count: dealCount }),
          label: t("bannerTitle", { category: name, max: maxDiscount }),
        }))}
        viewDeals={t("viewDeals")}
        viewShop={t("viewShop")}
        nav={t("scenes")}
        sceneNames={lines("sceneNames")}
      />
      {/* 움직임 줄이기나 WebGL이 없는 기기에서 무대 아래에 보이는 할인 목록. 무대가 도는 동안에는 무대 안의 카드가 대신한다. */}
      <Stack
        as="section"
        aria-labelledby="deal-list"
        className={styles.list}
        maxW="7xl"
        mx="auto"
        px={{ base: "4", md: "8" }}
        pt="12"
        gap="5"
      >
        <Heading as="h2" id="deal-list" size="xl" fontWeight="600">
          {t("staticList")}
        </Heading>
        <SimpleGrid as="ul" listStyleType="none" columns={{ base: 1, sm: 2, lg: 3 }} gap="3">
          {deals.map((deal) => (
            <li key={deal.category}>
              <Link
                asChild
                display="block"
                borderWidth="1px"
                borderColor="border"
                rounded="lg"
                p="4"
                color="fg"
                _hover={{ borderColor: "accent.solid", textDecoration: "none" }}
              >
                <NextLink href={`/event/${deal.category}`}>
                  {/* 화면 전환: 이 제목이 할인 목록 배너의 제목(h1)으로 이어진다. */}
                  <ViewTransition
                    name={dealTitleTransitionName(deal.category)}
                    share="deal-title"
                    default="none"
                  >
                    <Box fontWeight="700">
                      {t("bannerTitle", {
                        category: deal.name,
                        max: deal.maxDiscount,
                      })}
                    </Box>
                  </ViewTransition>
                  <Text fontSize="sm" color="fg.muted">
                    {t("dealCount", { count: deal.dealCount })}
                  </Text>
                </NextLink>
              </Link>
            </li>
          ))}
        </SimpleGrid>
      </Stack>
    </>
  );
}
