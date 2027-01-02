/**
 * 브라우저 데모 DB의 본체(Valtio 스토어 + localStorage).
 * Valtio의 proxy로 만든 객체는 평범한 객체처럼 `state.x = 1`로 바꾸면 되고, 바뀐 것을 지켜보는 쪽(subscribe·useSnapshot)이 알아챈다.
 */
import { findProduct } from "@01/catalog";
import { useEffect } from "react";
import { proxy, type Snapshot, snapshot, subscribe, useSnapshot } from "valtio";
import { type DemoDb, type DemoOrder, type DemoUser, parseDemoDb } from "./schema";
import { buildDemoSeed } from "./seed";

/**
 * 주문 품목만큼 재고를 줄이거나(sign -1) 되돌린다(sign 1). 고친 적 없는 상품은 상품 목록의 재고에서 시작하고, 0 아래로는 내려가지 않는다.
 * 서버 모드의 changeStock(entities/product/api/stock.ts)과 같은 규칙이다.
 */
function moveStock(db: DemoDb, order: DemoOrder, sign: 1 | -1): void {
  for (const item of order.items) {
    const base = db.stock[item.productSlug] ?? findProduct(item.productSlug)?.stock;
    // 상품 목록에서 사라진 상품은 재고를 따지지 않는다.
    if (base === undefined) continue;
    db.stock[item.productSlug] = Math.max(0, base + sign * item.quantity);
  }
}

// localStorage 키. 이미 쓰고 있는 사용자의 데이터가 있으므로 이름을 바꾸지 않는다.
export const DEMO_DB_KEY = "01-demo-db";
export const DEMO_SESSION_KEY = "01-demo-session";

// 스토어. 서버 렌더와 마운트 전에는 늘 ready: false(빈 상태)라 서버 HTML과 첫 클라이언트 렌더가 같다(하이드레이션 경고 없음).
// 브라우저에서 마운트한 뒤에 저장값(없으면 시드)을 읽는다. 새로 고쳐도 남고, reset()으로 처음 상태가 된다.
export const demoState = proxy<{ ready: boolean; db: DemoDb; sessionUserId: string | null }>({
  ready: false,
  db: { version: 1, users: [], orders: [], stock: {}, edits: {} },
  sessionUserId: null,
});

// started: 동기화를 이미 시작했는지. syncing: 지금 저장소에서 읽어 오는 중인지(읽는 중의 변경을 다시 저장하지 않으려고).
let started = false;
let syncing = false;

/**
 * localStorage를 준다. 서버이거나(사생활 보호 설정 등으로) 접근이 막히면 null.
 */
function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/**
 * 저장값을 읽어 스토어에 채운다. 저장값이 없거나 깨졌으면 시드로 시작하고 그것을 저장한다.
 */
function load(): void {
  const store = storage();
  syncing = true;
  const saved = parseDemoDb(store?.getItem(DEMO_DB_KEY) ?? null);
  demoState.db = saved ?? buildDemoSeed();
  // 세션에 적힌 ID가 실제 사용자일 때만 로그인으로 본다(저장값을 손으로 바꾼 경우 대비).
  const session = store?.getItem(DEMO_SESSION_KEY) ?? null;
  demoState.sessionUserId = demoState.db.users.some((user) => user.id === session) ? session : null;
  demoState.ready = true;
  syncing = false;
  if (!saved) save();
}

/**
 * 스토어를 저장소에 쓴다. snapshot은 proxy의 "지금 값"을 평범한 객체로 꺼낸다.
 */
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

/**
 * 브라우저에서 한 번만: 저장값을 읽고, 그 뒤의 변경을 저장소에 쓴다.
 */
export function startDemoSync(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  load();
  // 세 번째 인자 true(notifyInSync): 변경 즉시(동기) 저장한다. 결제 직후 페이지를 옮겨도 주문이 남는다.
  subscribe(
    demoState,
    () => {
      if (!syncing) save();
    },
    true,
  );
  // storage 이벤트는 "다른 탭"이 저장소를 바꿨을 때 온다. 다시 읽어 탭끼리 맞춘다.
  window.addEventListener("storage", (event) => {
    if (event.key === DEMO_DB_KEY || event.key === DEMO_SESSION_KEY) load();
  });
}

// 읽기 전용 데모 DB 사본의 타입
export type DemoDbView = Snapshot<DemoDb>;

/**
 * 지금 데모 DB(읽기 전용 사본). 처음 부르면 저장값을 읽는다. 훅이 아니라서 이벤트 핸들러·데모 액션에서 쓴다.
 */
export function readDemoDb(): DemoDbView {
  startDemoSync();
  return snapshot(demoState).db;
}

/**
 * 지금 로그인한 데모 사용자. 없으면 null
 */
export function demoSessionUser(): DemoUser | null {
  startDemoSync();
  const { db, sessionUserId } = snapshot(demoState);
  return db.users.find((user) => user.id === sessionUserId) ?? null;
}

// 스토어를 바꾸는 함수 모음. 컴포넌트가 스토어를 직접 고치지 않고 이 함수만 부르게 해 바뀌는 곳을 한눈에 보이게 한다.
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
    // unshift: 새 주문을 맨 앞에 넣어 "최근 주문"이 먼저 보인다.
    demoState.db.orders.unshift(order);
    // 승인된 주문의 품목만큼 재고를 줄인다.
    moveStock(demoState.db, order, -1);
  },
  // 관리자가 상품 재고를 고친다(이 브라우저의 데모 DB에만 남는다).
  setStock(slug: string, stock: number): void {
    startDemoSync();
    demoState.db.stock[slug] = stock;
  },
  // 관리자가 상품 이름·정가를 고친다. 이미 들어온 주문은 그때의 이름·금액을 따로 적어 두므로 바뀌지 않는다.
  setProduct(slug: string, name: string, price: number): void {
    startDemoSync();
    demoState.db.edits[slug] = { name, price };
  },
  // 관리자가 인트로에서 내려갈 지역을 고른다.
  setRegion(region: string): void {
    startDemoSync();
    demoState.db.region = region;
  },
  setOrderStatus(orderId: string, status: string): boolean {
    startDemoSync();
    const order = demoState.db.orders.find((row) => row.id === orderId);
    if (!order) return false;
    // 취소되면 재고를 되돌리고, 관리자가 취소를 되돌리면 다시 줄인다(취소 ↔ 다른 상태로 넘어갈 때만).
    const wasCancelled = order.status === "cancelled";
    const isCancelled = status === "cancelled";
    if (!wasCancelled && isCancelled) moveStock(demoState.db, order, 1);
    if (wasCancelled && !isCancelled) moveStock(demoState.db, order, -1);
    order.status = status;
    return true;
  },
  // 데모 데이터와 로그인을 지우고 시드로 되돌린다(안내 띠의 "데모 데이터 초기화").
  reset(): void {
    startDemoSync();
    syncing = true;
    storage()?.removeItem(DEMO_DB_KEY);
    storage()?.removeItem(DEMO_SESSION_KEY);
    syncing = false;
    load();
  },
};

/**
 * 데모 DB를 읽는 훅. 마운트 전·서버 렌더에서는 ready: false다. enabled가 false면 저장소를 건드리지 않는다(서버 모드).
 * useSnapshot이 준 값에서 실제로 읽은 칸이 바뀔 때만 컴포넌트가 다시 그려진다.
 */
export function useDemoDb(enabled = true) {
  useEffect(() => {
    if (enabled) startDemoSync();
  }, [enabled]);
  return useSnapshot(demoState);
}
