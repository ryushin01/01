"use client";

import { cartTotals } from "../model/cart";
import { useCart } from "../model/store";

/**
 * 장바구니에 담긴 수량의 합(머리글 배지). 서버 렌더와 마운트 전에는 0이다.
 */
export function useCartCount(): number {
  return cartTotals(useCart()).count;
}
