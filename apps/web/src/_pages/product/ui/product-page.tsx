/**
 * 상품 상세 화면(`/shop/products/<slug>`): 큰 그림, 이름·가격·소재, 장바구니 담기, (선글라스) 가상 착용, 함께 하면 좋은 상품.
 */
import { recommend } from "@01/catalog";
import { Badge, Box, Grid, Heading, HStack, Link, SimpleGrid, Stack, Text } from "@chakra-ui/react";
import type { Metadata } from "next";
import NextLink from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import {
  findProduct,
  PRODUCTS,
  PriceTag,
  ProductCard,
  ProductImage,
  pick,
  productImagePath,
  salePrice,
  stockOf,
} from "@/entities/product";
import { stockOverrides } from "@/entities/product/index.server";
import { WishButton } from "@/features/wishlist";
import { isDemo } from "@/shared/config";
import { siteUrl } from "@/shared/config/index.server";
import { JsonLdScript, pageMetadata, productJsonLd } from "@/shared/seo";
import { AddToCart } from "./add-to-cart";
import { ImageZoom } from "./image-zoom";
import { RecentProducts } from "./recent-products";
import { StockText } from "./stock-text";
import { TrackView } from "./track-view";
import { TryOn } from "./try-on";

// Next 16에서는 params가 Promise다.
interface Props {
  params: Promise<{ slug: string }>;
}

// 정적 데모는 상품 화면 48개를 빌드 때 미리 만든다. 서버 모드는 요청 때 그리므로 두지 않는다
// (있으면 "미리 만든 화면"으로 여겨, 요청 때 쿠키를 읽는 순간 500이 난다).
export const generateStaticParams = isDemo
  ? (): Array<{ slug: string }> => PRODUCTS.map((product) => ({ slug: product.slug }))
  : undefined;

// 탭 제목·설명·공유 카드를 상품 정보로 채운다.
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = findProduct((await params).slug);
  if (!product) return {};
  const locale = await getLocale();
  const tc = await getTranslations("common");
  return pageMetadata({
    title: pick(product.name, locale),
    description: pick(product.summary, locale),
    path: `/shop/products/${product.slug}`,
    siteName: tc("brandLong"),
    locale,
  });
}

export async function ProductPage({ params }: Props) {
  const product = findProduct((await params).slug);
  // 없는 상품이면 404. notFound()는 예외를 던지므로 이 줄 뒤에서는 product가 있다고 TypeScript가 안다.
  if (!product) notFound();
  const locale = await getLocale();
  const t = await getTranslations("product");
  const tc = await getTranslations();
  // 지금 재고: 서버 모드는 관리자가 고친 값(DB)까지 반영한다. 정적 데모는 빌드 때 DB가 없으므로 코드의 값으로 그리고, 브라우저가 덮어쓴다.
  const stock = stockOf(product, isDemo ? {} : await stockOverrides());
  const name = pick(product.name, locale);
  // 함께 하면 좋은 상품 네 개: 이 상품과 어울리는 카테고리, 같은 자리·스타일을 기준으로 추천한다.
  const pairs = recommend({
    basedOn: [product.slug],
    occasion: product.occasions[0],
    styles: product.styles,
    limit: 4,
  });
  return (
    <Stack maxW="7xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="16">
      {/* 검색 엔진용 구조화 데이터(상품 이름·가격·경로). 화면에는 보이지 않는다. */}
      <JsonLdScript
        data={productJsonLd({
          baseUrl: siteUrl(),
          slug: product.slug,
          name,
          description: pick(product.summary, locale),
          imagePath: productImagePath(product.slug),
          price: salePrice(product),
          categoryName: tc(`categories.${product.category}.name`),
          categorySlug: product.category,
          homeName: tc("common.nav.home"),
          shopName: tc("common.nav.shop"),
        })}
      />
      {/* 넓은 화면은 좌우 두 칸(그림 | 정보), 좁은 화면은 위아래로 쌓인다. */}
      <Grid
        templateColumns={{ base: "1fr", md: "1fr 1fr" }}
        gap={{ base: "6", md: "12" }}
        alignItems="start"
      >
        {/* priority: 이 화면에서 가장 큰 그림이라 먼저 받는다. 대체 텍스트는 "○○ 상품 사진". */}
        {/* 그림 위에 "크게 보기" 버튼을 겹친다(ImageZoom이 절대 위치로 오른쪽 위에 놓임). */}
        <Box position="relative">
          <ProductImage slug={product.slug} alt={t("imageAlt", { name })} priority />
          <ImageZoom
            src={productImagePath(product.slug)}
            name={name}
            alt={t("imageAlt", { name })}
          />
        </Box>
        <Stack gap="5">
          {/* 카테고리로 돌아가는 링크(작은 대문자) */}
          <Link
            asChild
            fontSize="sm"
            color="accent.fg"
            letterSpacing="0.16em"
            textTransform="uppercase"
          >
            <NextLink href={`/shop/category/${product.category}`}>
              {tc(`categories.${product.category}.name`)}
            </NextLink>
          </Link>
          <Heading as="h1" size="3xl" fontWeight="600">
            {name}
          </Heading>
          <Text color="fg.muted">{pick(product.summary, locale)}</Text>
          <PriceTag product={product} size="lg" />
          {/* 상품 정보: <dl>의 "이름(dt) - 값(dd)" 짝을 두 칸 격자로 놓는다. */}
          <Box
            as="dl"
            display="grid"
            gridTemplateColumns="auto 1fr"
            columnGap="6"
            rowGap="2"
            fontSize="sm"
          >
            <Text as="dt" color="fg.muted">
              {t("material")}
            </Text>
            <Text as="dd">{pick(product.material, locale)}</Text>
            <Text as="dt" color="fg.muted">
              {t("occasions")}
            </Text>
            <HStack as="dd" gap="1" wrap="wrap">
              {product.occasions.map((occasion) => (
                <Badge key={occasion} variant="outline">
                  {tc(`occasions.${occasion}`)}
                </Badge>
              ))}
            </HStack>
            <Text as="dt" color="fg.muted">
              {t("styles")}
            </Text>
            <HStack as="dd" gap="1" wrap="wrap">
              {product.styles.map((style) => (
                <Badge key={style} variant="outline">
                  {tc(`styles.${style}`)}
                </Badge>
              ))}
            </HStack>
            {/* 재고: 관리자가 고친 값을 반영한다(공개 데모는 브라우저에서 읽으므로 클라이언트 컴포넌트) */}
            <StockText slug={product.slug} stock={stock} />
            <dd />
          </Box>
          {/* 재고가 0이면 담기 버튼을 잠근다(AddToCart 안에서). */}
          <AddToCart slug={product.slug} name={name} stock={stock} />
          {/* 찜 버튼. 상세에서는 그림 위가 아니라 담기 버튼 아래에 둔다. */}
          <HStack gap="2">
            <WishButton slug={product.slug} name={name} />
            <Text fontSize="sm" color="fg.muted">
              {t("wishHint")}
            </Text>
          </HStack>
          {/* 선글라스만 가상 착용을 보여 준다. render.kind로 좁혔기 때문에 TryOn에 선글라스 값만 넘어간다. */}
          {product.render.kind === "sunglasses" ? (
            <TryOn spec={product.render} name={name} />
          ) : null}
        </Stack>
      </Grid>
      {/* 함께 하면 좋은 상품과 추천 이유(어울리는 조합 · 같은 자리 · 같은 스타일 · 할인 중) */}
      <Stack as="section" aria-labelledby="pairs-title" gap="5">
        <Heading as="h2" id="pairs-title" size="xl" fontWeight="600">
          {t("pairs")}
        </Heading>
        <SimpleGrid as="ul" listStyleType="none" columns={{ base: 2, md: 4 }} gap="4">
          {pairs.map(({ product: item, reasons }) => (
            <li key={item.slug}>
              <ProductCard product={item} />
              <Text fontSize="xs" color="fg.muted" mt="1">
                {reasons.map((reason) => t(`reasons.${reason}`)).join(" · ")}
              </Text>
            </li>
          ))}
        </SimpleGrid>
      </Stack>
      {/* 최근 본 상품(지금 상품은 빼고). 본 기록이 없으면 아무것도 그리지 않는다. */}
      <RecentProducts exclude={product.slug} />
      {/* 이 상품을 "최근 본 상품"에 기록한다(화면에는 아무것도 그리지 않음). */}
      <TrackView slug={product.slug} />
    </Stack>
  );
}
