/**
 * 서버 모드의 상품 이름·정가 고치기 테스트: 메모리 PGlite에 실제 SQL로 저장한다.
 * 관리자가 아닌 요청은 서버가 거부하고, 끝난 주문의 품목은 편집 뒤에도 그대로인지 본다.
 */
import { afterAll, beforeEach, expect, mock, test } from "bun:test";

// 서버 묶음 밖에서 가져오면 오류를 내는 모듈은 빈 것으로 바꾸고, 로그인한 사람은 시험마다 정한다.
mock.module("server-only", () => ({}));
mock.module("next/cache", () => ({ revalidatePath: () => {} }));
let role: "admin" | "customer" | null = null;
mock.module("@/shared/auth/index.server", () => ({
  currentUser: async () => (role ? { id: "u-1", name: "손님", email: "a@b.c", role } : null),
}));
process.env.PGLITE_DATA_DIR = "memory://product-test";
const { updateProduct } = await import("./update-product");
const { productEdits } = await import("@/entities/product/index.server");
const { getDb, schema } = await import("@/shared/db");

const slug = "orbit-01-black";

beforeEach(async () => {
  role = null;
  await (await getDb()).delete(schema.productOverrides);
});
afterAll(() => mock.restore());

test("로그인하지 않았거나 관리자가 아니면 서버가 거부하고 아무것도 저장하지 않는다", async () => {
  expect(await updateProduct(slug, "새 이름", "1000")).toEqual({ ok: false });
  role = "customer";
  expect(await updateProduct(slug, "새 이름", "1000")).toEqual({ ok: false });
  expect(await productEdits()).toEqual({});
});

test("관리자가 고치면 저장되고, 다시 고치면 덮어쓰며, 잘못된 값은 저장하지 않는다", async () => {
  role = "admin";
  expect(await updateProduct(slug, "새 이름", "1000")).toEqual({ ok: true });
  expect(await updateProduct(slug, "더 새 이름", "2000")).toEqual({ ok: true });
  expect(await updateProduct(slug, " ", "3000")).toEqual({ ok: false });
  expect(await updateProduct(slug, "이름", "-3000")).toEqual({ ok: false });
  expect(await updateProduct("no-such-product", "이름", "3000")).toEqual({ ok: false });
  expect(await productEdits()).toEqual({ [slug]: { name: "더 새 이름", price: 2000 } });
});

test("이미 끝난 주문의 상품 이름과 금액은 편집 뒤에도 그대로다", async () => {
  const db = await getDb();
  await db
    .insert(schema.user)
    .values({ id: "u-1", name: "손님", email: "a@b.c" })
    .onConflictDoNothing();
  await db.insert(schema.orders).values({
    id: "ord-edit",
    userId: "u-1",
    status: "delivered",
    subtotal: 5000,
    discount: 0,
    shippingFee: 3000,
    total: 8000,
    recipient: "손님",
    phone: "01000000000",
    postcode: "00000",
    address: "서울",
  });
  await db.insert(schema.orderItems).values({
    orderId: "ord-edit",
    productSlug: slug,
    category: "sunglasses",
    name: "살 때의 이름",
    unitPrice: 5000,
    salePrice: 5000,
    quantity: 1,
  });
  const read = async () => ({
    orders: await db.select().from(schema.orders),
    items: await db.select().from(schema.orderItems),
  });
  const before = await read();
  role = "admin";
  expect(await updateProduct(slug, "완전히 다른 이름", "777")).toEqual({ ok: true });
  expect(await read()).toEqual(before);
});
