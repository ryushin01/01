/** 관리 대시보드 집계(순수 함수, 단위 테스트 대상) */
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

export function dayKey(date: Date): string {
  // 서울 기준 날짜(YYYY-MM-DD)
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(date);
}

export function dailyRevenue(orders: readonly OrderForStats[], now: Date, days = 14) {
  const buckets = new Map<string, number>();
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    buckets.set(dayKey(new Date(now.getTime() - offset * 86400000)), 0);
  }
  for (const order of orders) {
    if (order.status === "cancelled") continue;
    const key = dayKey(order.createdAt);
    if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + order.total);
  }
  return [...buckets.entries()].map(([date, amount]) => ({ date, amount }));
}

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

export function kpis(orders: readonly OrderForStats[]) {
  const valid = orders.filter((order) => order.status !== "cancelled");
  const revenue = valid.reduce((sum, order) => sum + order.total, 0);
  return {
    revenue,
    orders: valid.length,
    average: valid.length ? Math.round(revenue / valid.length) : 0,
    customers: new Set(valid.map((order) => order.userId)).size,
  };
}
