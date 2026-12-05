import { z } from "zod";
import { cartLineSchema } from "@/entities/cart";
import { paymentMethodSchema } from "@/entities/order";

/** 유효기간 MM/YY가 이번 달이거나 그 뒤인지 */
export function isFutureExpiry(value: string, now: Date = new Date()): boolean {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/**
 * 주문서. 오류 메시지는 화면 문구 키(checkout.errors.*)다.
 * 카드 결제일 때만 카드 칸을 검사한다.
 */
export const checkoutFormSchema = z
  .object({
    recipient: z.string().trim().min(2, "recipient").max(30, "recipient"),
    phone: z
      .string()
      .trim()
      .regex(/^01[016789]-?\d{3,4}-?\d{4}$/, "phone"),
    postcode: z
      .string()
      .trim()
      .regex(/^\d{5}$/, "postcode"),
    address: z.string().trim().min(5, "address").max(120, "address"),
    memo: z.string().trim().max(100).optional(),
    method: paymentMethodSchema,
    cardNumber: z.string().optional(),
    cardExpiry: z.string().optional(),
    cardCvc: z.string().optional(),
    agree: z.boolean().refine((value) => value, "agree"),
  })
  .superRefine((value, context) => {
    if (value.method !== "card") return;
    if (digitsOnly(value.cardNumber ?? "").length !== 16) {
      context.addIssue({ code: "custom", path: ["cardNumber"], message: "cardNumber" });
    }
    if (!isFutureExpiry(value.cardExpiry ?? "")) {
      context.addIssue({ code: "custom", path: ["cardExpiry"], message: "cardExpiry" });
    }
    if (!/^\d{3}$/.test(value.cardCvc ?? "")) {
      context.addIssue({ code: "custom", path: ["cardCvc"], message: "cardCvc" });
    }
  });
export type CheckoutForm = z.infer<typeof checkoutFormSchema>;

export const placeOrderSchema = z.object({
  form: checkoutFormSchema,
  lines: z.array(cartLineSchema).min(1).max(50),
});
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;

export type PlaceOrderResult =
  | { ok: true; orderId: string }
  | { ok: false; error: "auth" | "invalid" | "empty" | "declined" };

/** 주문 번호: ord-YYMMDD-임의 8자 */
export function newOrderId(now: Date = new Date()): string {
  const date = now.toISOString().slice(2, 10).replace(/-/g, "");
  return `ord-${date}-${crypto.randomUUID().slice(0, 8)}`;
}
