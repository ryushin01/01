/**
 * 결제 대행 연결부. "결제를 맡기는 쪽"의 모양(인터페이스)을 정해 두면
 * 시험 결제를 실제 대행사로 바꿀 때 주문 코드(place-order)를 고치지 않아도 된다.
 */
import type { PaymentMethod } from "@/entities/order";
import { digitsOnly } from "./schema";

// 결제 대행사가 지켜야 할 모양. 실제 대행사를 붙일 때 이 인터페이스를 구현한다(키는 서버 환경 변수에만 둔다).
export interface PaymentGateway {
  readonly name: string;
  charge(request: ChargeRequest): Promise<ChargeResult>;
}

// 결제 요청: 주문 번호, 금액, 수단, (카드일 때) 카드 번호
export interface ChargeRequest {
  orderId: string;
  amount: number;
  method: PaymentMethod;
  cardNumber?: string;
}

// 결제 결과: 승인 또는 거절(사유 포함). status로 갈리는 구별된 유니온이다.
export type ChargeResult =
  | { status: "approved"; transactionKey: string; cardLast4: string | null }
  | { status: "declined"; transactionKey: string; reason: "card_declined" | "invalid_amount" };

// 시험용 거절 카드 번호(이 번호로 결제하면 거절 흐름을 볼 수 있다)
export const DECLINE_CARD = "4000000000000002";

// 시험 결제(목업). 네트워크를 쓰지 않아 오프라인에서도 결과가 같다.
// 4000 0000 0000 0002 카드는 거절, 그 밖의 카드·계좌이체·간편결제는 승인.
export const mockGateway: PaymentGateway = {
  name: "mock",
  async charge(request) {
    // 거래 키: 주문 번호 + 지금 시각을 36진수로 줄인 값(시험용이라 겹치지 않기만 하면 된다)
    const transactionKey = `test_${request.orderId}_${Date.now().toString(36)}`;
    if (request.amount <= 0)
      return { status: "declined", transactionKey, reason: "invalid_amount" };
    const digits = digitsOnly(request.cardNumber ?? "");
    if (request.method === "card" && digits === DECLINE_CARD) {
      return { status: "declined", transactionKey, reason: "card_declined" };
    }
    return {
      status: "approved",
      transactionKey,
      cardLast4: request.method === "card" ? digits.slice(-4) : null,
    };
  },
};
