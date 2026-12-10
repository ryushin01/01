/**
 * 주문 엔티티의 공개 API(브라우저에서 써도 되는 것): 데모 DB 조회, 집계, 상태·결제 수단 값.
 * 서버 DB 조회는 index.server.ts로 따로 낸다.
 */
export { demoAdminData, demoOrderOf, demoOrdersOf } from "./api/browser-queries";
export {
  canCancelKeepingPoints,
  earnedPoints,
  MIN_PAYMENT,
  maxUsablePoints,
  POINT_RATE_PERCENT,
  pointsBalance,
} from "./model/points";
export { couponUsage, dailyRevenue, kpis, revenueByCategory } from "./model/stats";
export {
  ORDER_STATUSES,
  type OrderStatus,
  orderStatusSchema,
  PAYMENT_METHODS,
  type PaymentMethod,
  paymentMethodSchema,
} from "./model/status";
