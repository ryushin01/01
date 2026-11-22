"use client";

import { cartTotals } from "../model/cart";
import { useCart } from "../model/store";

/** 장바구니에 담긴 수량(머리글 배지) */
export function useCartCount(): number {
  return cartTotals(useCart()).count;
}
