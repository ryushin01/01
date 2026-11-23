"use client";

import { useEffect } from "react";
import { proxy, subscribe, useSnapshot } from "valtio";
import { addLine, type CartLine, parseCart, setQuantity } from "./cart";

export const CART_STORAGE_KEY = "01-cart";

/**
 * 장바구니 Valtio 스토어. 서버에서는 어떤 코드도 값을 바꾸지 않아(바꾸는 곳은 브라우저 이벤트와
 * 효과뿐) 요청 사이에 공유돼도 늘 빈 목록이다. 브라우저에서는 마운트 뒤 localStorage 값을
 * 읽어 채우므로 서버 HTML과 첫 클라이언트 렌더가 같아 hydration 경고가 나지 않는다.
 */
export const cartState = proxy<{ lines: CartLine[] }>({ lines: [] });

let started = false;
let syncing = false;

function load(): void {
  syncing = true;
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    cartState.lines = raw ? parseCart(JSON.parse(raw)) : [];
  } catch {
    cartState.lines = [];
  }
  syncing = false;
}

/** 브라우저에서 한 번만: 저장값을 읽고, 이후 변경을 같은 키·같은 형식(CartLine[] JSON)으로 저장한다. */
export function startCartSync(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  load();
  // notifyInSync: true — 변경 즉시(동기) 저장해 페이지 이동 직전에도 값이 남는다.
  subscribe(
    cartState,
    () => {
      if (syncing) return;
      try {
        window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartState.lines));
      } catch {
        // 저장소가 막혀 있어도(사생활 보호 모드 등) 이번 화면에서는 동작한다.
      }
    },
    true,
  );
  window.addEventListener("storage", (event) => {
    if (event.key === CART_STORAGE_KEY) load();
  });
}

export const cartActions = {
  add: (slug: string, quantity = 1) => {
    startCartSync();
    cartState.lines = addLine(cartState.lines, slug, quantity);
  },
  set: (slug: string, quantity: number) => {
    startCartSync();
    cartState.lines = setQuantity(cartState.lines, slug, quantity);
  },
  clear: () => {
    startCartSync();
    cartState.lines = [];
  },
};

/** 장바구니 줄 목록(브라우저 localStorage와 동기화, 서버 렌더에서는 빈 목록) */
export function useCart(): readonly CartLine[] {
  useEffect(() => {
    startCartSync();
  }, []);
  return useSnapshot(cartState).lines;
}
