"use client";

/**
 * 관리자가 고친 상품 이름·정가를 화면에 얹는 훅.
 * 공개 데모는 브라우저 데모 DB에서, 서버 모드는 레이아웃이 내려 준 값(ProductEditsProvider)에서 읽는다.
 * 상품 이름·가격을 그리거나 가격으로 거르고 늘어놓는 화면은 모두 이 훅을 거친다.
 */
import { applyEdit, editedCatalog, type Product, type ProductEdits } from "@01/catalog";
import { createContext, type ReactNode, useContext } from "react";
import { isDemo } from "@/shared/config";
import { useDemoDb } from "@/shared/demo";

const EditsContext = createContext<ProductEdits>({});

export function ProductEditsProvider({
  edits,
  children,
}: {
  edits: ProductEdits;
  children: ReactNode;
}) {
  return <EditsContext value={edits}>{children}</EditsContext>;
}

function useProductEdits(): ProductEdits {
  const fromServer = useContext(EditsContext);
  const demo = useDemoDb(isDemo);
  return isDemo ? demo.db.edits : fromServer;
}

/** 고친 값을 얹은 상품 하나 */
export function useEditedProduct(product: Product): Product {
  return applyEdit(product, useProductEdits());
}

/** 고친 값을 얹은 상품 목록 전부 */
export function useCatalog(): readonly Product[] {
  return editedCatalog(useProductEdits());
}
