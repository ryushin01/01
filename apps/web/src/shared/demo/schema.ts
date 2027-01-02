import * as z from "zod/mini";

/**
 * 브라우저 데모 DB(localStorage 한 키) 형식. 서버 DB 스키마(shared/db/schema.ts)의 쇼핑몰 표를
 * 주문 하나에 품목·결제를 묶은 모양으로 옮겼다. 저장값은 사용자가 바꿀 수 있으므로 읽을 때마다 zod로 검증한다.
 */
export const demoUserSchema = z.object({
  id: z.string().check(z.minLength(1), z.maxLength(80)),
  name: z.string().check(z.minLength(1), z.maxLength(60)),
  email: z.string().check(z.maxLength(120)),
  role: z.enum(["customer", "admin"]),
  /** 가입한 계정의 비밀번호 SHA-256(hex). 시드 데모 계정은 공개 비밀번호로 확인하므로 null */
  passwordHash: z.nullable(z.string().check(z.maxLength(64))),
});
export type DemoUser = z.infer<typeof demoUserSchema>;

export const demoOrderItemSchema = z.object({
  id: z.int().check(z.nonnegative()),
  productSlug: z.string().check(z.maxLength(80)),
  category: z.string().check(z.maxLength(40)),
  name: z.string().check(z.maxLength(120)),
  unitPrice: z.int().check(z.nonnegative()),
  salePrice: z.int().check(z.nonnegative()),
  quantity: z.int().check(z.positive(), z.lte(99)),
});
export type DemoOrderItem = z.infer<typeof demoOrderItemSchema>;

export const demoPaymentSchema = z.object({
  id: z.string().check(z.maxLength(80)),
  provider: z.string().check(z.maxLength(20)),
  method: z.string().check(z.maxLength(20)),
  amount: z.int().check(z.nonnegative()),
  cardLast4: z.nullable(z.string().check(z.maxLength(4))),
  transactionKey: z.string().check(z.maxLength(80)),
});
export type DemoPayment = z.infer<typeof demoPaymentSchema>;

export const demoOrderSchema = z.object({
  id: z.string().check(z.regex(/^ord-[\w-]{1,40}$/)),
  userId: z.string().check(z.maxLength(80)),
  status: z.string().check(z.maxLength(20)),
  subtotal: z.int().check(z.nonnegative()),
  discount: z.int().check(z.nonnegative()),
  shippingFee: z.int().check(z.nonnegative()),
  total: z.int().check(z.nonnegative()),
  recipient: z.string().check(z.maxLength(60)),
  phone: z.string().check(z.maxLength(20)),
  postcode: z.string().check(z.maxLength(10)),
  address: z.string().check(z.maxLength(160)),
  memo: z.nullable(z.string().check(z.maxLength(200))),
  // 쿠폰 칸은 나중에 생겨, 그 전에 저장한 브라우저 데이터에는 없을 수 있다(없으면 쿠폰을 안 쓴 주문).
  couponCode: z.optional(z.nullable(z.string().check(z.maxLength(20)))),
  couponDiscount: z.optional(z.int().check(z.nonnegative())),
  // 적립금 칸도 나중에 생겨 선택이다(없으면 0).
  pointsUsed: z.optional(z.int().check(z.nonnegative())),
  pointsEarned: z.optional(z.int().check(z.nonnegative())),
  createdAt: z.iso.datetime(),
  items: z.array(demoOrderItemSchema).check(z.maxLength(40)),
  payment: z.nullable(demoPaymentSchema),
});
export type DemoOrder = z.infer<typeof demoOrderSchema>;

export const demoDbSchema = z.object({
  version: z.literal(1),
  users: z.array(demoUserSchema).check(z.maxLength(500)),
  orders: z.array(demoOrderSchema).check(z.maxLength(2000)),
  // 관리자가 고친 상품 재고(slug → 개수). 없는 상품은 코드의 재고를 쓴다.
  // 이 칸이 생기기 전에 저장한 데모 DB도 그대로 읽히게 기본값을 빈 객체로 둔다.
  stock: z._default(
    z.record(z.string().check(z.regex(/^[a-z0-9-]{1,80}$/)), z.int().check(z.gte(0), z.lte(9999))),
    {},
  ),
  // 관리자가 고친 상품 이름·정가(slug → 값). 재고와 같은 까닭으로 기본값은 빈 객체다.
  edits: z._default(
    z.record(
      z.string().check(z.regex(/^[a-z0-9-]{1,80}$/)),
      z.object({
        name: z.string().check(z.minLength(1), z.maxLength(60)),
        price: z.int().check(z.gte(1), z.lte(10_000_000)),
      }),
    ),
    {},
  ),
  // 관리자가 고른 인트로 지역. 고른 적 없으면 없다.
  region: z.optional(z.string().check(z.maxLength(40))),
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
