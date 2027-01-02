"use client";

/**
 * 카테고리 상품 목록과 정렬·가격대·스타일 메뉴. 서버 모드와 정적 데모가 함께 쓴다(조건 값만 다른 곳에서 온다).
 */
import { STYLES, type Style } from "@01/catalog";
import { Box, Grid, HStack, Link, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  type Category,
  type ProductSort,
  productsIn,
  sortProducts,
  useCatalog,
} from "@/entities/product";
import { Dial } from "@/shared/ui";
import { ProductGrid } from "@/widgets/product-grid";
import { filterProducts, listingQuery, PRICE_RANGES, type PriceRange } from "../model/filter";

// 정렬 선택지: 주소에 쓰는 값(value)과 번역 문구의 키(key)
const SORTS: Array<{
  value: ProductSort;
  key: "sortPopular" | "sortPriceLow" | "sortPriceHigh" | "sortDiscount";
}> = [
  { value: "popular", key: "sortPopular" },
  { value: "price-asc", key: "sortPriceLow" },
  { value: "price-desc", key: "sortPriceHigh" },
  { value: "discount", key: "sortDiscount" },
];

// 메뉴 한 줄에 들어가는 선택지: 갈 주소, 보이는 글, 지금 고른 것인지
interface Choice {
  href: string;
  label: string;
  current: boolean;
}

/**
 * 선택지 한 줄(정렬·스타일이 같은 모양이라 하나로 묶었다).
 * 버튼이 아니라 링크다. 주소로 상태를 나타내면 새로 고침·공유·뒤로 가기가 그대로 동작한다.
 */
function ChoiceNav({ label, choices }: { label: string; choices: Choice[] }) {
  return (
    // nav + aria-label: 화면 낭독기가 "정렬 탐색", "가격대 탐색"처럼 구역을 구분해 읽는다.
    <Box as="nav" aria-label={label}>
      <HStack as="ul" listStyleType="none" gap="2" wrap="wrap" align="center">
        {/* 줄 머리의 이름표. nav의 이름과 같은 글이라 낭독기에는 숨긴다(두 번 읽지 않게). */}
        <Text as="li" aria-hidden="true" fontSize="sm" color="fg.muted" minW="14">
          {label}
        </Text>
        {choices.map((choice) => (
          <li key={choice.href}>
            <Link
              asChild
              display="inline-flex"
              minH="10"
              alignItems="center"
              px="4"
              rounded="xl"
              borderWidth="1px"
              borderColor={choice.current ? "accent.solid" : "border"}
              color={choice.current ? "accent.fg" : "fg"}
              fontSize="sm"
            >
              {/* 지금 고른 것에는 aria-current와 강조색 */}
              <NextLink href={choice.href} aria-current={choice.current ? "true" : undefined}>
                {choice.label}
              </NextLink>
            </Link>
          </li>
        ))}
      </HStack>
    </Box>
  );
}

export function CategoryListing({
  category,
  sort,
  price = "all",
  style = null,
}: {
  category: Category;
  sort: ProductSort;
  price?: PriceRange;
  style?: Style | null;
}) {
  const t = useTranslations("category");
  const ts = useTranslations("styles");
  const router = useRouter();
  // 거른 뒤에 정렬한다.
  const products = sortProducts(
    filterProducts(productsIn(category, useCatalog()), { price, style }),
    sort,
  );
  // 한 조건만 바꾼 주소를 만든다. 나머지 조건은 지금 값을 그대로 둔다.
  const href = (change: { sort?: ProductSort; price?: PriceRange; style?: Style | null }) =>
    `/shop/category/${category}${listingQuery({ sort, price, style, ...change })}`;
  return (
    <>
      <Grid templateColumns={{ base: "1fr", lg: "1fr 30rem" }} gap={{ base: "5", lg: "10" }}>
        <Stack gap="3">
          <ChoiceNav
            label={t("sort")}
            choices={SORTS.map((option) => ({
              href: href({ sort: option.value }),
              label: t(option.key),
              current: sort === option.value,
            }))}
          />
          <ChoiceNav
            label={t("style")}
            choices={[
              { href: href({ style: null }), label: t("styleAll"), current: style === null },
              ...STYLES.map((value) => ({
                href: href({ style: value }),
                label: ts(value),
                current: style === value,
              })),
            ]}
          />
        </Stack>
        {/* 가격대는 다이얼로 고른다. 눈금의 글이 링크라 누르거나 Tab으로도 고른다. */}
        <Box as="nav" aria-label={t("price")}>
          <Dial
            value={PRICE_RANGES.indexOf(price)}
            gap={19}
            steps={PRICE_RANGES.length}
            onTurn={(next) => {
              const range = PRICE_RANGES[next];
              if (range) router.push(href({ price: range }), { scroll: false });
            }}
            marks={PRICE_RANGES.map((range, at) => ({
              at,
              content: (
                <NextLink
                  href={href({ price: range })}
                  scroll={false}
                  aria-current={price === range ? "true" : undefined}
                >
                  {t(`prices.${range}`)}
                </NextLink>
              ),
            }))}
            title={t(`prices.${price}`)}
            note={t("price")}
          />
        </Box>
      </Grid>
      {/* role="status": 조건을 바꿔 개수가 달라지면 화면 낭독기가 읽어 준다. */}
      <Text role="status" fontSize="sm" color="fg.muted">
        {products.length > 0 ? t("shown", { count: products.length }) : t("noMatch")}
      </Text>
      {/* 첫 줄(4개)의 그림은 화면에 바로 보이므로 먼저 받는다. */}
      <ProductGrid products={products} priorityCount={4} />
    </>
  );
}
