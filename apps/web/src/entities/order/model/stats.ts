/**
 * 관리 대시보드 집계(순수 함수). 화면·DB와 떨어져 있어 단위 테스트로 숫자를 확인할 수 있다.
 * 집계에 필요한 칸만 가진 작은 모양을 받으므로 서버 DB 행과 데모 DB 행을 모두 넘길 수 있다.
 */
export interface OrderForStats {
  id: string;
  userId: string;
  total: number;
  status: string;
  createdAt: Date;
}
export interface ItemForStats {
  category: string;
  salePrice: number;
  quantity: number;
  orderStatus: string;
}

/**
 * 서울 기준 날짜 글자(YYYY-MM-DD). "en-CA" 표기가 마침 2026-12-08 형식이라 이 로케일을 쓴다.
 */
export function dayKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(date);
}

/**
 * 최근 N일(기본 14일)의 날짜별 매출. 주문이 없는 날도 0으로 채워 그래프가 끊기지 않게 한다.
 */
export function dailyRevenue(orders: readonly OrderForStats[], now: Date, days = 14) {
  // 날짜 → 금액. Map은 넣은 순서를 기억하므로 오래된 날부터 차례로 넣어 둔다.
  const buckets = new Map<string, number>();
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    buckets.set(dayKey(new Date(now.getTime() - offset * 86400000)), 0);
  }
  for (const order of orders) {
    // 취소된 주문은 매출에서 뺀다.
    if (order.status === "cancelled") continue;
    const key = dayKey(order.createdAt);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + order.total);
  }
  // Map을 [{ date, amount }] 배열로 바꾼다(차트 라이브러리가 받는 모양).
  return [...buckets.entries()].map(([date, amount]) => ({ date, amount }));
}

/**
 * 카테고리별 매출(큰 순서)
 */
export function revenueByCategory(items: readonly ItemForStats[]) {
  const totals = new Map<string, number>();
  for (const item of items) {
    if (item.orderStatus === "cancelled") continue;
    totals.set(item.category, (totals.get(item.category) ?? 0) + item.salePrice * item.quantity);
  }
  return [...totals.entries()]
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);
}

/**
 * 요약 숫자 넷: 매출, 주문 수, 평균 주문 금액, 구매 고객 수
 */
export function kpis(orders: readonly OrderForStats[]) {
  const valid = orders.filter((order) => order.status !== "cancelled");
  const revenue = valid.reduce((sum, order) => sum + order.total, 0);
  return {
    revenue,
    orders: valid.length,
    // 주문이 없으면 0으로 나누지 않는다.
    average: valid.length ? Math.round(revenue / valid.length) : 0,
    // Set에 넣으면 같은 사람이 여러 번 주문해도 한 번만 센다.
    customers: new Set(valid.map((order) => order.userId)).size,
  };
}

/**
 * 쿠폰별 사용 횟수와 할인 합계(취소한 주문 제외). 쿠폰을 안 쓴 주문은 건너뛰고, 할인이 큰 쿠폰부터 돌려준다.
 */
export function couponUsage(
  orders: readonly { status: string; couponCode?: string | null; couponDiscount?: number }[],
) {
  const usage = new Map<string, { count: number; discount: number }>();
  for (const order of orders) {
    // 취소한 주문과 쿠폰 없는 주문은 세지 않는다.
    if (order.status === "cancelled" || !order.couponCode) continue;
    const row = usage.get(order.couponCode) ?? { count: 0, discount: 0 };
    usage.set(order.couponCode, {
      count: row.count + 1,
      discount: row.discount + (order.couponDiscount ?? 0),
    });
  }
  // 할인 합계가 큰 쿠폰이 위로 오게 정렬한다.
  return [...usage.entries()]
    .map(([code, row]) => ({ code, ...row }))
    .sort((a, b) => b.discount - a.discount);
}
