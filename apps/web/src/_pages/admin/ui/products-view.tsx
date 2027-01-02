"use client";

/**
 * 상품 화면: 위는 행성 지도(지점 하나가 카테고리 하나), 아래는 상품마다 가격·할인·재고와 지금까지 팔린 수량.
 * 지점을 고르면 표가 그 카테고리만 보인다.
 */
import { Badge, Button, HStack, Table, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import {
  CATEGORIES,
  type Category,
  formatKrw,
  parseCategory,
  pick,
  stockOf,
  useCatalog,
} from "@/entities/product";
import { LINK, OPAQUE, Panel } from "./panel";
import { PlanetMap } from "./planet-scenes";
import { ProductEditor } from "./product-editor";
import { StockEditor } from "./stock-editor";

// 카테고리마다 행성 위의 착륙 지점
const PLACES: Record<Category, { x: number; z: number }> = {
  sunglasses: { x: -9, z: -6 },
  suits: { x: 2, z: -9 },
  ties: { x: 10, z: -3 },
  bracelets: { x: -7, z: 6 },
  rings: { x: 3, z: 3 },
  necklaces: { x: 11, z: 8 },
};

export function ProductsView({
  items,
  stock,
}: {
  // 지금까지 팔린 품목
  items: ReadonlyArray<{ productSlug: string; quantity: number }>;
  stock: Readonly<Record<string, number>>;
}) {
  const t = useTranslations("admin.products");
  const [picked, setPicked] = useState<Category | null>(null);
  const tc = useTranslations("categories");
  const locale = useLocale();
  // 관리자가 고친 이름·정가를 얹은 목록(고친 적 없으면 코드의 값)
  const catalog = useCatalog();
  // 상품 slug → 팔린 수량. 품목을 한 번 훑으며 더해 둔다.
  const sold = new Map<string, number>();
  for (const item of items)
    sold.set(item.productSlug, (sold.get(item.productSlug) ?? 0) + item.quantity);
  const rows = catalog.filter((product) => !picked || product.category === picked);
  return (
    <>
      <PlanetMap
        title={t("mapTitle")}
        help={t("mapHelp")}
        sites={CATEGORIES.map((id) => ({ id, name: tc(`${id}.name`), ...PLACES[id] }))}
        selected={picked}
        onSelect={(id) => setPicked(id === null ? null : parseCategory(id))}
      />
      <Panel>
        <HStack justify="space-between" gap="4" wrap="wrap" pb="4">
          <Text role="status" fontSize="lg" fontWeight="600">
            {picked
              ? t("showing", { name: tc(`${picked}.name`), count: rows.length })
              : t("showingAll", { count: rows.length })}
          </Text>
          {picked ? (
            <Button size="sm" variant="outline" rounded="full" onClick={() => setPicked(null)}>
              {t("showAll")}
            </Button>
          ) : null}
        </HStack>
        <Table.ScrollArea position="relative">
          <Table.Root size="sm" css={OPAQUE}>
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>{t("name")}</Table.ColumnHeader>
                <Table.ColumnHeader>{t("category")}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t("price")}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t("discount")}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t("stock")}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t("sold")}</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {rows.map((product) => (
                <Table.Row key={product.slug}>
                  <Table.Cell>
                    <NextLink href={`/shop/products/${product.slug}`} style={LINK}>
                      {pick(product.name, locale)}
                    </NextLink>
                    {/* 이름·정가 고치기. 저장하면 상품 목록과 상세에 바로 보인다. */}
                    <ProductEditor
                      slug={product.slug}
                      name={product.name.ko}
                      price={product.price}
                    />
                  </Table.Cell>
                  <Table.Cell>{tc(`${product.category}.name`)}</Table.Cell>
                  <Table.Cell textAlign="end">{formatKrw(product.price, locale)}</Table.Cell>
                  <Table.Cell textAlign="end">
                    {product.discountRate ? <Badge>{product.discountRate}%</Badge> : "-"}
                  </Table.Cell>
                  <Table.Cell textAlign="end">
                    {/* 관리자가 고친 재고(없으면 코드의 재고)를 보여 주고 바로 고칠 수 있게 한다. */}
                    <StockEditor
                      slug={product.slug}
                      name={pick(product.name, locale)}
                      stock={stockOf(product, stock)}
                    />
                  </Table.Cell>
                  <Table.Cell textAlign="end">{sold.get(product.slug) ?? 0}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      </Panel>
    </>
  );
}
