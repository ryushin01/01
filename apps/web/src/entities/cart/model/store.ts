"use client";

/**
 * 장바구니 스토어(Valtio + localStorage). 구조는 브라우저 데모 DB(shared/demo/store.ts)와 같다.
 */
import { useEffect } from "react";
import { proxy, subscribe, useSnapshot } from "valtio";
import { addLine, type CartLine, parseCart, setQuantity } from "./cart";

// 저장 키와 형식(CartLine[] JSON)은 바꾸지 않는다. 이미 담아 둔 사용자의 장바구니가 사라지기 때문이다.
export const CART_STORAGE_KEY = "01-cart";

// 서버에서는 어떤 코드도 값을 바꾸지 않아(바꾸는 곳은 브라우저 이벤트와 이펙트뿐) 요청 사이에 공유돼도 늘 빈 목록이다.
// 브라우저에서는 마운트 뒤에 저장값을 읽어 채우므로 서버 HTML과 첫 클라이언트 렌더가 같다.
export const cartState = proxy<{ lines: CartLine[] }>({ lines: [] });

let started = false;
let syncing = false;

/**
 * 저장값을 읽는다. parseCart가 zod로 검사해 형식이 틀린 줄은 버린다. JSON이 깨졌으면 빈 장바구니.
 */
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

/**
 * 브라우저에서 한 번만: 저장값을 읽고, 그 뒤의 변경을 같은 키·같은 형식으로 저장한다.
 */
export function startCartSync(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  load();
  // 세 번째 인자 true(notifyInSync): 변경 즉시(동기) 저장해 페이지 이동 직전에 담은 것도 남는다.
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
  // 다른 탭에서 장바구니가 바뀌면 다시 읽는다.
  window.addEventListener("storage", (event) => {
    if (event.key === CART_STORAGE_KEY) load();
  });
}

// 장바구니를 바꾸는 함수. 계산은 순수 함수(addLine·setQuantity)가 하고 여기서는 결과를 스토어에 넣기만 한다.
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

/**
 * 장바구니 줄 목록을 읽는 훅(localStorage와 동기화, 서버 렌더에서는 빈 목록).
 * 이펙트는 마운트 뒤 브라우저에서만 돌므로 저장소를 읽는 일을 여기서 시작한다.
 */
export function useCart(): readonly CartLine[] {
  useEffect(() => {
    startCartSync();
  }, []);
  return useSnapshot(cartState).lines;
}
