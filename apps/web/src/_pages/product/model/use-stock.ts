"use client";

/**
 * 상품 상세의 "지금 재고". 서버 모드에서는 서버가 고친 재고까지 반영한 값을 넘겨주므로 그대로 쓰고,
 * 공개 데모에서는 화면을 미리 만들어 두었으므로(정적 내보내기) 브라우저의 데모 DB에서 관리자가 고친 재고를 읽어 덮어쓴다.
 */
import { isDemo } from "@/shared/config";
import { useDemoDb } from "@/shared/demo";

export function useStock(slug: string, stock: number): number {
  // useDemoDb(false): 서버 모드에서는 데모 DB를 켜지 않는다(훅은 늘 같은 순서로 불러야 해서 조건문 대신 인자로 끈다).
  const demo = useDemoDb(isDemo);
  return isDemo ? (demo.db.stock[slug] ?? stock) : stock;
}
