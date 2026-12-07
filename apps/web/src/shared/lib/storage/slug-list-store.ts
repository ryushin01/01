"use client";

/**
 * 상품 slug 목록을 브라우저 저장소(localStorage)에 두는 작은 스토어를 만든다. 찜 목록과 최근 본 상품이 함께 쓴다.
 * 장바구니 스토어(entities/cart/model/store.ts)와 같은 규칙이다: 서버에서는 값을 바꾸지 않고,
 * 화면이 붙은 뒤에만 저장값을 읽으며, 다른 탭에서 바뀌면 다시 읽는다. 서버가 없어도(공개 데모·오프라인) 동작한다.
 */
import { useEffect } from "react";
import { proxy, subscribe, useSnapshot } from "valtio";

// 저장값은 사용자가 고칠 수 있으므로 읽을 때 모양을 확인한다. slug는 소문자·숫자·하이픈 80자까지.
const SLUG = /^[a-z0-9-]{1,80}$/;

/**
 * 저장값이 "slug 글자의 배열"인지 확인한다. 검사가 이것 하나라 zod 대신 직접 쓴다
 * (찜 버튼은 상품 카드마다 붙어 여러 화면에 실리므로, 검사 라이브러리를 그 화면들에 끌어들이지 않게).
 */
function isSlugList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string" && SLUG.test(item));
}

/**
 * `key`는 localStorage 키, `max`는 담을 수 있는 최대 개수다. 넘치면 오래된 것(목록의 끝)부터 버린다.
 */
export function createSlugListStore(key: string, max: number) {
  // proxy: 값이 바뀌면 이 값을 읽는 컴포넌트가 다시 그려지는 Valtio 상태
  const state = proxy<{ slugs: string[] }>({ slugs: [] });
  // 저장소 연결을 한 번만 하려는 표시, 저장소에서 읽는 중이라는 표시(읽은 값을 되쓰지 않게)
  let started = false;
  let syncing = false;

  function load(): void {
    syncing = true;
    try {
      const raw = window.localStorage.getItem(key);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      state.slugs = isSlugList(parsed) ? parsed.slice(0, max) : [];
    } catch {
      // 저장값이 깨졌거나 저장소를 쓸 수 없으면 빈 목록으로 시작한다.
      state.slugs = [];
    }
    syncing = false;
  }

  function start(): void {
    if (started || typeof window === "undefined") return;
    started = true;
    load();
    subscribe(
      state,
      () => {
        if (syncing) return;
        try {
          window.localStorage.setItem(key, JSON.stringify(state.slugs));
        } catch {
          // 저장 공간이 없거나 막혀 있어도 화면은 계속 쓸 수 있게 둔다.
        }
      },
      // true: 바뀌는 즉시 알린다(기본은 한 틱 뒤에 묶어서 알림).
      true,
    );
    // storage 이벤트는 "다른 탭"이 저장소를 바꿨을 때만 온다.
    window.addEventListener("storage", (event) => {
      if (event.key === key) load();
    });
  }

  return {
    state,
    start,
    /** 있으면 빼고, 없으면 맨 앞에 넣는다(찜 켜기·끄기). */
    toggle(slug: string): void {
      start();
      state.slugs = state.slugs.includes(slug)
        ? state.slugs.filter((item) => item !== slug)
        : [slug, ...state.slugs].slice(0, max);
    },
    /** 맨 앞으로 옮긴다. 없으면 맨 앞에 넣는다(최근 본 상품). */
    touch(slug: string): void {
      start();
      state.slugs = [slug, ...state.slugs.filter((item) => item !== slug)].slice(0, max);
    },
    clear(): void {
      start();
      state.slugs = [];
    },
  };
}

export type SlugListStore = ReturnType<typeof createSlugListStore>;

/**
 * 컴포넌트에서 스토어의 목록을 읽는 훅. 서버 렌더와 마운트 전에는 빈 목록이다.
 * 저장소 연결(start)은 브라우저에서만 할 수 있으므로 화면이 붙은 뒤(이펙트)에 한다.
 */
export function useSlugList(store: SlugListStore): readonly string[] {
  useEffect(() => {
    store.start();
  }, [store]);
  return useSnapshot(store.state).slugs;
}
