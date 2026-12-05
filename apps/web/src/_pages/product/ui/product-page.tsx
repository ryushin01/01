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
} from "@/entities/product";
import { isDemo } from "@/shared/config";
import { siteUrl } from "@/shared/config/index.server";
import { JsonLdScript, pageMetadata, productJsonLd } from "@/shared/seo";
import { AddToCart } from "./add-to-cart";
import { TryOn } from "./try-on";

interface Props {
  params: Promise<{ slug: string }>;
}

/**
 * 정적 데모는 상품 화면을 모두 미리 만든다. 서버 모드는 요청 때 그리므로 두지 않는다
 * (있으면 미리 만든 화면으로 여겨 요청 때 쿠키를 읽는 순간 500이 난다).
 */
export const generateStaticParams = isDemo
  ? (): Array<{ slug: string }> => PRODUCTS.map((product) => ({ slug: product.slug }))
  : undefined;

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
  if (!product) notFound();
  const locale = await getLocale();
  const t = await getTranslations("product");
  const tc = await getTranslations();
  const name = pick(product.name, locale);
  const pairs = recommend({
    basedOn: [product.slug],
    occasion: product.occasions[0],
    styles: product.styles,
    limit: 4,
  });
  return (
    <Stack maxW="7xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="16">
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
      <Grid
        templateColumns={{ base: "1fr", md: "1fr 1fr" }}
        gap={{ base: "6", md: "12" }}
        alignItems="start"
      >
        <ProductImage slug={product.slug} alt={t("imageAlt", { name })} priority />
        <Stack gap="5">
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
            <Text as="dt" color="fg.muted">
              {t("stock", { count: product.stock })}
            </Text>
            <dd />
          </Box>
          <AddToCart slug={product.slug} name={name} disabled={product.stock === 0} />
          {product.render.kind === "sunglasses" ? (
            <TryOn spec={product.render} name={name} />
          ) : null}
        </Stack>
      </Grid>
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
    </Stack>
  );
}
