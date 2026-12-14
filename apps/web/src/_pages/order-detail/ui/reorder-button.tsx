"use client";

/**
 * 주문 상세의 "같은 상품 다시 담기" 버튼. 이 주문의 품목 가운데 지금도 살 수 있는 것을 장바구니에 담고 결과를 알린다.
 * 장바구니는 브라우저에 있어 서버 모드·공개 데모·오프라인에서 똑같이 동작한다.
 */
import { Button, Link, Stack, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cartActions } from "@/entities/cart";
import { isDemo } from "@/shared/config";
import { useDemoDb } from "@/shared/demo";
import { planReorder } from "../model/reorder";

export function ReorderButton({
  items,
}: {
  items: ReadonlyArray<{ productSlug: string; quantity: number }>;
}) {
  const t = useTranslations("orders.reorder");
  // 공개 데모는 관리 화면에서 고친 재고가 브라우저 데모 DB에 있다(없으면 상품 목록의 재고).
  const demo = useDemoDb(isDemo);
  // 마지막으로 누른 결과(담은 품목 수·뺀 품목 수). 누르기 전에는 안내를 보이지 않는다.
  const [result, setResult] = useState<{ added: number; skipped: number } | null>(null);

  function reorder() {
    const plan = planReorder(items, (slug, stock) =>
      isDemo ? (demo.db.stock[slug] ?? stock) : stock,
    );
    for (const line of plan.lines) cartActions.add(line.slug, line.quantity);
    setResult({ added: plan.lines.length, skipped: plan.skipped });
  }

  return (
    <Stack gap="3" align="start">
      <Button type="button" variant="outline" rounded="full" onClick={reorder}>
        {t("button")}
      </Button>
      {/* 결과는 화면 전환 없이 바뀌므로 role="status"로 알린다. */}
      {result ? (
        <Text role="status">
          {result.added > 0 ? t("added", { count: result.added }) : t("none")}
          {result.added > 0 && result.skipped > 0
            ? ` ${t("skipped", { count: result.skipped })}`
            : null}
          {result.added > 0 ? (
            <>
              {" "}
              <Link asChild color="accent.fg" textDecoration="underline">
                <NextLink href="/cart">{t("toCart")}</NextLink>
              </Link>
            </>
          ) : null}
        </Text>
      ) : null}
    </Stack>
  );
}
