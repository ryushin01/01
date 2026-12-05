import { useEffect } from "react";
import { proxy, type Snapshot, snapshot, subscribe, useSnapshot } from "valtio";
import { type DemoDb, type DemoOrder, type DemoUser, parseDemoDb } from "./schema";
import { buildDemoSeed } from "./seed";

export const DEMO_DB_KEY = "01-demo-db";
export const DEMO_SESSION_KEY = "01-demo-session";

/**
 * 브라우저 데모 DB(Valtio 스토어 + localStorage). 정적 데모(서버 없음)에서 계정·세션·주문을 맡는다.
 * 서버 렌더에서는 늘 ready: false(빈 상태)라 서버 HTML과 첫 클라이언트 렌더가 같고,
 * 브라우저에서 마운트 뒤 저장값(없으면 시드)을 읽는다. 새로 고쳐도 남고, resetDemo()로 처음 상태가 된다.
 */
export const demoState = proxy<{ ready: boolean; db: DemoDb; sessionUserId: string | null }>({
  ready: false,
  db: { version: 1, users: [], orders: [] },
  sessionUserId: null,
});

let started = false;
let syncing = false;

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function load(): void {
  const store = storage();
  syncing = true;
  const saved = parseDemoDb(store?.getItem(DEMO_DB_KEY) ?? null);
  demoState.db = saved ?? buildDemoSeed();
  const session = store?.getItem(DEMO_SESSION_KEY) ?? null;
  demoState.sessionUserId = demoState.db.users.some((user) => user.id === session) ? session : null;
  demoState.ready = true;
  syncing = false;
  if (!saved) save();
}

function save(): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(DEMO_DB_KEY, JSON.stringify(snapshot(demoState).db));
    if (demoState.sessionUserId) store.setItem(DEMO_SESSION_KEY, demoState.sessionUserId);
    else store.removeItem(DEMO_SESSION_KEY);
  } catch {
    // 저장소가 막혀 있어도(사생활 보호 모드 등) 이번 화면에서는 동작한다.
  }
}

/** 브라우저에서 한 번만: 저장값을 읽고, 이후 변경을 바로(동기) 저장한다. */
export function startDemoSync(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  load();
  subscribe(
    demoState,
    () => {
      if (!syncing) save();
    },
    true,
  );
  window.addEventListener("storage", (event) => {
    if (event.key === DEMO_DB_KEY || event.key === DEMO_SESSION_KEY) load();
  });
}

/** 읽기 전용 데모 DB 사본 */
export type DemoDbView = Snapshot<DemoDb>;

/** 지금 데모 DB(읽기 전용 사본). 처음 부르면 저장값을 읽는다. */
export function readDemoDb(): DemoDbView {
  startDemoSync();
  return snapshot(demoState).db;
}

/** 지금 로그인한 데모 사용자. 없으면 null */
export function demoSessionUser(): DemoUser | null {
  startDemoSync();
  const { db, sessionUserId } = snapshot(demoState);
  return db.users.find((user) => user.id === sessionUserId) ?? null;
}

export const demoActions = {
  signIn(userId: string | null): void {
    startDemoSync();
    demoState.sessionUserId = userId;
  },
  addUser(user: DemoUser): void {
    startDemoSync();
    demoState.db.users.push(user);
  },
  addOrder(order: DemoOrder): void {
    startDemoSync();
    demoState.db.orders.unshift(order);
  },
  setOrderStatus(orderId: string, status: string): boolean {
    startDemoSync();
    const order = demoState.db.orders.find((row) => row.id === orderId);
    if (!order) return false;
    order.status = status;
    return true;
  },
  /** 데모 데이터와 로그인을 지우고 시드로 되돌린다. */
  reset(): void {
    startDemoSync();
    syncing = true;
    storage()?.removeItem(DEMO_DB_KEY);
    storage()?.removeItem(DEMO_SESSION_KEY);
    syncing = false;
    load();
  },
};

/** 데모 DB 스냅숏(마운트 전·서버 렌더에서는 ready: false). enabled가 false면 저장소를 건드리지 않는다. */
export function useDemoDb(enabled = true) {
  useEffect(() => {
    if (enabled) startDemoSync();
  }, [enabled]);
  return useSnapshot(demoState);
}
