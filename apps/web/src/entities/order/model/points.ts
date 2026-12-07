/**
 * 적립금 규칙(순수 함수). 적립·사용은 주문에 적힌 값(pointsEarned·pointsUsed)으로만 계산하므로 별도 잔액 표가 없다.
 * 취소한 주문은 적립을 없애고 쓴 적립금을 돌려준다(잔액 계산에서 그 주문을 빼면 된다).
 */

// 결제 금액의 1%를 적립한다.
export const POINT_RATE_PERCENT = 1;
// 적립금을 써도 결제 금액은 이 금액 아래로 내려가지 않는다(시험 결제 대행사가 0원 결제를 거절한다).
export const MIN_PAYMENT = 1000;

/**
 * 결제 금액에 대한 적립 예정 금액(1원 아래는 버린다)
 */
export function earnedPoints(paid: number): number {
  return Math.floor((paid * POINT_RATE_PERCENT) / 100);
}

/**
 * 이번 주문에서 쓸 수 있는 최대 적립금: 잔액과 "결제 금액 - 최소 결제 금액" 중 작은 값
 */
export function maxUsablePoints(balance: number, payable: number): number {
  return Math.max(0, Math.min(balance, payable - MIN_PAYMENT));
}

/**
 * 한 손님의 적립금 잔액 = 취소하지 않은 주문의 (적립 - 사용) 합
 */
export function pointsBalance(
  orders: ReadonlyArray<{
    userId: string;
    status: string;
    pointsEarned?: number | null;
    pointsUsed?: number | null;
  }>,
  userId: string,
): number {
  // 취소한 주문을 빼면 쓴 적립금은 돌아오고 그 주문의 적립은 사라진다.
  return orders
    .filter((order) => order.userId === userId && order.status !== "cancelled")
    .reduce((sum, order) => sum + (order.pointsEarned ?? 0) - (order.pointsUsed ?? 0), 0);
}
