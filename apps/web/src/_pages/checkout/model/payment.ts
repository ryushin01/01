import type { PaymentMethod } from "@/entities/order";
import { digitsOnly } from "./schema";

/** 결제 대행 연결부. 실제 대행사(예: 토스페이먼츠)를 붙일 때 이 모양을 구현한다. */
export interface PaymentGateway {
  readonly name: string;
  charge(request: ChargeRequest): Promise<ChargeResult>;
}

export interface ChargeRequest {
  orderId: string;
  amount: number;
  method: PaymentMethod;
  cardNumber?: string;
}

export type ChargeResult =
  | { status: "approved"; transactionKey: string; cardLast4: string | null }
  | { status: "declined"; transactionKey: string; reason: "card_declined" | "invalid_amount" };

/** 시험 거절 카드 */
export const DECLINE_CARD = "4000000000000002";

/**
 * 시험 결제(목업). 네트워크를 쓰지 않아 오프라인에서도 같다.
 * - 4000 0000 0000 0002 카드는 거절, 그 밖의 카드·계좌이체·간편결제는 승인
 */
export const mockGateway: PaymentGateway = {
  name: "mock",
  async charge(request) {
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
