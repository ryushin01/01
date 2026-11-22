"use client";

import { useSyncExternalStore } from "react";
import { addLine, type CartLine, parseCart, setQuantity } from "./cart";

const KEY = "01-cart";
const listeners = new Set<() => void>();
let cache: CartLine[] | null = null;
const EMPTY: CartLine[] = [];

function read(): CartLine[] {
  if (cache) return cache;
  try {
    const raw = window.localStorage.getItem(KEY);
    cache = raw ? parseCart(JSON.parse(raw)) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(lines: CartLine[]): void {
  cache = lines;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // 저장소가 막혀 있어도(사생활 보호 모드 등) 이번 화면에서는 동작한다.
  }
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) {
      cache = null;
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export const cartActions = {
  add: (slug: string, quantity = 1) => write(addLine(read(), slug, quantity)),
  set: (slug: string, quantity: number) => write(setQuantity(read(), slug, quantity)),
  clear: () => write([]),
};

/** 장바구니 줄 목록(브라우저 localStorage, 서버 렌더에서는 빈 목록) */
export function useCart(): CartLine[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
