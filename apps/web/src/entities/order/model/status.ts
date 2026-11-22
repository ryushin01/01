import { z } from "zod";

export const ORDER_STATUSES = ["paid", "preparing", "shipped", "delivered", "cancelled"] as const;
export const orderStatusSchema = z.enum(ORDER_STATUSES);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const PAYMENT_METHODS = ["card", "transfer", "easy"] as const;
export const paymentMethodSchema = z.enum(PAYMENT_METHODS);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export function toStatus(value: string): OrderStatus {
  const parsed = orderStatusSchema.safeParse(value);
  return parsed.success ? parsed.data : "paid";
}

export function toMethod(value: string): PaymentMethod {
  const parsed = paymentMethodSchema.safeParse(value);
  return parsed.success ? parsed.data : "card";
}
