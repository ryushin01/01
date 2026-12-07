/**
 * 주문서의 검사 규칙과 주문 번호 만들기. 화면(React Hook Form)과 서버(Server Action)가 같은 스키마를 쓴다.
 */
import * as z from "zod/mini";
import { cartLineSchema } from "@/entities/cart";
import { paymentMethodSchema } from "@/entities/order";

/**
 * 카드 유효기간 "MM/YY"가 이번 달이거나 그 뒤인지.
 * 정규식의 괄호 둘이 월(01~12)과 연도 두 자리를 꺼낸다. getMonth()는 0부터 세므로 1을 더한다.
 */
export function isFutureExpiry(value: string, now: Date = new Date()): boolean {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value);
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  return year > now.getFullYear() || (year === now.getFullYear() && month >= now.getMonth() + 1);
}

/**
 * 숫자만 남긴다. "4242 4242-4242 4242" → "4242424242424242"(`\D`는 숫자가 아닌 글자)
 */
export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

// 주문서. 오류 메시지 자리의 글자는 화면 문구 키(checkout.errors.*)다.
export const checkoutFormSchema = z
  .object({
    recipient: z
      .string()
      .check(z.trim(), z.minLength(2, "recipient"), z.maxLength(30, "recipient")),
    phone: z.string().check(
      z.trim(),
      // 휴대전화 번호: 010·011·016~019로 시작, 하이픈은 있어도 없어도 된다.
      z.regex(/^01[016789]-?\d{3,4}-?\d{4}$/, "phone"),
    ),
    postcode: z.string().check(
      z.trim(),
      // 우편번호 다섯 자리
      z.regex(/^\d{5}$/, "postcode"),
    ),
    address: z.string().check(z.trim(), z.minLength(5, "address"), z.maxLength(120, "address")),
    memo: z.optional(z.string().check(z.trim(), z.maxLength(100))),
    method: paymentMethodSchema,
    cardNumber: z.optional(z.string()),
    cardExpiry: z.optional(z.string()),
    cardCvc: z.optional(z.string()),
    // 동의 체크: true여야 통과한다. refine은 "이 조건을 만족해야 한다"는 맞춤 검사다.
    agree: z.boolean().check(z.refine((value) => value, "agree")),
  })
  // 객체 전체에 거는 check: 여러 칸을 함께 보는 검사. 카드 결제일 때만 카드 칸 셋을 검사하고, 오류를 해당 칸(path)에 붙인다.
  .check((context) => {
    const { value } = context;
    if (value.method !== "card") return;
    if (digitsOnly(value.cardNumber ?? "").length !== 16) {
      context.issues.push({
        code: "custom",
        input: value,
        path: ["cardNumber"],
        message: "cardNumber",
      });
    }
    if (!isFutureExpiry(value.cardExpiry ?? "")) {
      context.issues.push({
        code: "custom",
        input: value,
        path: ["cardExpiry"],
        message: "cardExpiry",
      });
    }
    if (!/^\d{3}$/.test(value.cardCvc ?? "")) {
      context.issues.push({ code: "custom", input: value, path: ["cardCvc"], message: "cardCvc" });
    }
  });
export type CheckoutForm = z.infer<typeof checkoutFormSchema>;

// 주문 요청 전체: 주문서 + 장바구니 줄(1~50줄) + 쿠폰 코드(선택, 20자 이하)
export const placeOrderSchema = z.object({
  form: checkoutFormSchema,
  lines: z.array(cartLineSchema).check(z.minLength(1), z.maxLength(50)),
  coupon: z.optional(z.string().check(z.maxLength(20))),
  // 쓸 적립금(원, 선택). 서버가 잔액·한도를 다시 확인한다.
  points: z.optional(z.int().check(z.nonnegative())),
});
export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;

// 주문 결과: 성공이면 주문 번호, 실패면 사유(로그인 필요 · 입력 오류 · 빈 장바구니 · 재고 부족 · 쓸 수 없는 쿠폰 · 결제 거절)
export type PlaceOrderResult =
  | { ok: true; orderId: string }
  | {
      ok: false;
      error:
        | "auth"
        | "invalid"
        | "empty"
        | "stock"
        | "coupon"
        | "couponUsed"
        | "points"
        | "declined";
    };

/**
 * 주문 번호: ord-YYMMDD-임의 8자. toISOString()의 "2026-12-08…"에서 "26-12-08"을 잘라 하이픈을 뗀다.
 */
export function newOrderId(now: Date = new Date()): string {
  const date = now.toISOString().slice(2, 10).replace(/-/g, "");
  return `ord-${date}-${crypto.randomUUID().slice(0, 8)}`;
}
