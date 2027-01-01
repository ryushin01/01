"use client";

/**
 * 서버 컴포넌트 안에서 상품 이름·가격 글자만 그리는 조각. 관리자가 고친 값이 있으면 그 값을 보여 준다.
 */
import { useLocale } from "next-intl";
import { useEditedProduct } from "../model/edits";
import { pick } from "../model/localize";
import { formatKrw, type Product, salePrice } from "../model/product";

export function ProductName({ product }: { product: Product }) {
  return pick(useEditedProduct(product).name, useLocale());
}

/** kind: 판매가(할인한 값) 또는 정가 */
export function ProductPrice({ product, kind }: { product: Product; kind: "sale" | "original" }) {
  const edited = useEditedProduct(product);
  return formatKrw(kind === "sale" ? salePrice(edited) : edited.price, useLocale());
}
