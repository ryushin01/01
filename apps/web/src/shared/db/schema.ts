import { boolean, index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

// ── Better Auth 기본 표(user·session·account·verification) ─────────────
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  /** customer | admin */
  role: text("role").notNull().default("customer"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_user_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("account_user_idx").on(table.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

// ── 쇼핑몰 ─────────────────────────────────────────────
export const orders = pgTable(
  "orders",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** paid | preparing | shipped | delivered | cancelled */
    status: text("status").notNull().default("paid"),
    subtotal: integer("subtotal").notNull(),
    discount: integer("discount").notNull(),
    shippingFee: integer("shipping_fee").notNull(),
    total: integer("total").notNull(),
    recipient: text("recipient").notNull(),
    phone: text("phone").notNull(),
    postcode: text("postcode").notNull(),
    address: text("address").notNull(),
    memo: text("memo"),
    // 쓴 쿠폰(없으면 null)과 그 할인 금액. discount 칸에는 쿠폰 할인도 들어 있다(상품 할인 = discount - couponDiscount).
    couponCode: text("coupon_code"),
    couponDiscount: integer("coupon_discount").notNull().default(0),
    // 적립금: 이 주문에서 쓴 금액과 이 주문으로 쌓인 금액. total은 적립금을 뺀 실제 결제 금액이다.
    pointsUsed: integer("points_used").notNull().default(0),
    pointsEarned: integer("points_earned").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("orders_user_idx").on(table.userId),
    index("orders_created_idx").on(table.createdAt),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: serial("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productSlug: text("product_slug").notNull(),
    category: text("category").notNull(),
    name: text("name").notNull(),
    unitPrice: integer("unit_price").notNull(),
    salePrice: integer("sale_price").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (table) => [index("order_items_order_idx").on(table.orderId)],
);

export const payments = pgTable(
  "payments",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id").references(() => orders.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** 결제 대행 이름. 지금은 시험 결제(mock)만 있다. */
    provider: text("provider").notNull(),
    /** card | transfer | easy */
    method: text("method").notNull(),
    /** approved | declined */
    status: text("status").notNull(),
    amount: integer("amount").notNull(),
    cardLast4: text("card_last4"),
    transactionKey: text("transaction_key").notNull(),
    failureReason: text("failure_reason"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("payments_order_idx").on(table.orderId)],
);

/**
 * 관리자가 고친 상품 재고. 상품 목록은 코드(packages/catalog)에 있으므로, 바꾼 재고만 이 표에 둔다.
 * 표에 없는 상품은 코드의 재고를 그대로 쓴다.
 */
export const productStock = pgTable("product_stock", {
  slug: text("slug").primaryKey(),
  stock: integer("stock").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/**
 * 관리자가 고친 상품 이름(한국어)과 정가(원). 고친 상품만 줄이 있고, 없으면 코드의 상품 목록 값을 쓴다.
 * 끝난 주문은 order_items에 그때의 이름·가격을 적어 두므로 이 표를 바꿔도 그대로다.
 */
export const productOverrides = pgTable("product_overrides", {
  slug: text("slug").primaryKey(),
  name: text("name").notNull(),
  price: integer("price").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

/** 관리자가 고른 사이트 설정(이름 → 값). 지금은 인트로에서 내려갈 지역 하나다. */
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});
