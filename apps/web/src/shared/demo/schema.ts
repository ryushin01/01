import { z } from "zod";

/**
 * 브라우저 데모 DB(localStorage 한 키) 형식. 서버 DB 스키마(shared/db/schema.ts)의 쇼핑몰 표를
 * 주문 하나에 품목·결제를 묶은 모양으로 옮겼다. 저장값은 사용자가 바꿀 수 있으므로 읽을 때마다 zod로 검증한다.
 */
export const demoUserSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(60),
  email: z.string().max(120),
  role: z.enum(["customer", "admin"]),
  /** 가입한 계정의 비밀번호 SHA-256(hex). 시드 데모 계정은 공개 비밀번호로 확인하므로 null */
  passwordHash: z.string().max(64).nullable(),
});
export type DemoUser = z.infer<typeof demoUserSchema>;

export const demoOrderItemSchema = z.object({
  id: z.number().int().nonnegative(),
  productSlug: z.string().max(80),
  category: z.string().max(40),
  name: z.string().max(120),
  unitPrice: z.number().int().nonnegative(),
  salePrice: z.number().int().nonnegative(),
  quantity: z.number().int().positive().max(99),
});
export type DemoOrderItem = z.infer<typeof demoOrderItemSchema>;

export const demoPaymentSchema = z.object({
  id: z.string().max(80),
  provider: z.string().max(20),
  method: z.string().max(20),
  amount: z.number().int().nonnegative(),
  cardLast4: z.string().max(4).nullable(),
  transactionKey: z.string().max(80),
});
export type DemoPayment = z.infer<typeof demoPaymentSchema>;

export const demoOrderSchema = z.object({
  id: z.string().regex(/^ord-[\w-]{1,40}$/),
  userId: z.string().max(80),
  status: z.string().max(20),
  subtotal: z.number().int().nonnegative(),
  discount: z.number().int().nonnegative(),
  shippingFee: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  recipient: z.string().max(60),
  phone: z.string().max(20),
  postcode: z.string().max(10),
  address: z.string().max(160),
  memo: z.string().max(200).nullable(),
  createdAt: z.iso.datetime(),
  items: z.array(demoOrderItemSchema).max(40),
  payment: demoPaymentSchema.nullable(),
});
export type DemoOrder = z.infer<typeof demoOrderSchema>;

export const demoDbSchema = z.object({
  version: z.literal(1),
  users: z.array(demoUserSchema).max(500),
  orders: z.array(demoOrderSchema).max(2000),
});
export type DemoDb = z.infer<typeof demoDbSchema>;

/** 저장값을 읽는다. 형식이 맞지 않으면 null(시드로 다시 시작) */
export function parseDemoDb(raw: string | null): DemoDb | null {
  if (!raw) return null;
  try {
    const parsed = demoDbSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
