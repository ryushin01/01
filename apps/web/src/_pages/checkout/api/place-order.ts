"use server";

/**
 * 주문을 만드는 Server Action(서버 모드). 정적 데모 빌드는 place-order.demo.ts를 고른다.
 * 원칙 둘:
 * 1) 브라우저가 보낸 금액은 믿지 않는다. 받는 것은 "어떤 상품을 몇 개"뿐이고 금액은 서버가 상품 목록으로 다시 계산한다.
 * 2) 결제가 승인된 뒤에만 주문을 남긴다. 주문·품목·결제는 한 트랜잭션으로 묶어 일부만 저장되는 일이 없게 한다.
 */
import { editedCatalog, findProduct, salePrice } from "@01/catalog";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { earnedPoints, maxUsablePoints, pointsBalance } from "@/entities/order";
import { changeStock, productEdits, stockOverrides } from "@/entities/product/index.server";
import { currentUser } from "@/shared/auth/index.server";
import { getDb, schema } from "@/shared/db";
import { orderAmounts } from "../model/coupon";
import { mockGateway } from "../model/payment";
import { digitsOnly, newOrderId, type PlaceOrderResult, placeOrderSchema } from "../model/schema";
import { shortOfStock, stockFinder } from "../model/stock";

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  // 1) 로그인 확인
  const user = await currentUser();
  if (!user) return { ok: false, error: "auth" };
  // 2) 입력 검사(폼 값 + 장바구니 줄). 화면에서 이미 검사했어도 서버에서 한 번 더 한다.
  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { form, lines, coupon, points = 0 } = parsed.data;
  // 3) 금액 재계산(쿠폰 포함). 장바구니가 비었으면(모르는 상품뿐이면) 거절
  // 관리자가 고친 이름·정가(DB)를 얹은 목록으로 계산하고, 품목에도 같은 목록의 값을 적는다.
  const catalog = editedCatalog(await productEdits());
  const priced = orderAmounts(lines, coupon, catalog);
  if (!priced.ok) return { ok: false, error: "coupon" };
  const totals = priced.amounts;
  if (totals.count === 0) return { ok: false, error: "empty" };
  const db = await getDb();
  // 쿠폰 1회·적립금 잔액 확인. 결제 전에 한 번 보고, 저장 트랜잭션 안에서 한 번 더 본다
  // (같은 손님이 주문 둘을 동시에 넣어 같은 쿠폰·적립금을 두 번 쓰지 못하게).
  const reuse = async (q: Pick<typeof db, "select">): Promise<"couponUsed" | "points" | null> => {
    // 쿠폰은 손님마다 한 번만. "이 손님 + 이 쿠폰 + 취소되지 않은 주문"이 있으면 거절한다(데모의 couponUsedBy와 같은 조건).
    if (totals.coupon) {
      const used = await q
        .select({ id: schema.orders.id })
        .from(schema.orders)
        .where(
          and(
            eq(schema.orders.userId, user.id),
            eq(schema.orders.couponCode, totals.coupon.code),
            ne(schema.orders.status, "cancelled"),
          ),
        )
        .limit(1);
      if (used.length > 0) return "couponUsed";
    }
    // 적립금: 이 손님의 잔액(취소하지 않은 주문의 적립 - 사용)과 최소 결제 금액 안에서만 쓴다.
    if (points > 0) {
      const mine = await q.select().from(schema.orders).where(eq(schema.orders.userId, user.id));
      if (points > maxUsablePoints(pointsBalance(mine, user.id), totals.total)) return "points";
    }
    return null;
  };
  const early = await reuse(db);
  if (early) return { ok: false, error: early };
  const payTotal = totals.total - points;
  // 재고보다 많이 담았으면 결제를 시도하기 전에 막는다(화면의 품절 표시는 믿지 않는다).
  // 관리자가 고친 재고(DB)가 있으면 그 값으로 본다.
  if (shortOfStock(lines, stockFinder(await stockOverrides())).length > 0) {
    return { ok: false, error: "stock" };
  }

  // 4) 시험 결제. 실제 대행사를 붙이면 mockGateway 자리만 바뀐다.
  const orderId = newOrderId();
  const charge = await mockGateway.charge({
    orderId,
    amount: payTotal,
    method: form.method,
    cardNumber: form.cardNumber,
  });
  // 거절된 결제도 기록으로 남긴다(주문은 없으므로 orderId는 null). 카드 번호는 끝 네 자리만.
  if (charge.status === "declined") {
    await db.insert(schema.payments).values({
      id: `pay-${orderId}`,
      orderId: null,
      userId: user.id,
      provider: mockGateway.name,
      method: form.method,
      status: "declined",
      amount: payTotal,
      cardLast4: digitsOnly(form.cardNumber ?? "").slice(-4) || null,
      transactionKey: charge.transactionKey,
      failureReason: charge.reason,
    });
    return { ok: false, error: "declined" };
  }

  // 5) 승인: 주문 → 품목 → 결제를 한 트랜잭션으로 저장. 중간에 실패하면 모두 되돌려진다.
  // 결제 사이에 다른 주문이 같은 쿠폰·적립금을 썼다면 저장하지 않는다(시험 결제라 승인 취소는 하지 않음).
  const conflict = await db.transaction(async (tx) => {
    const late = await reuse(tx);
    if (late) return late;
    // 결제 사이에 다른 주문이 재고를 가져갔을 수 있어 트랜잭션 안에서 다시 확인한다.
    if (shortOfStock(lines, stockFinder(await stockOverrides(tx))).length > 0) return "stock";
    await tx.insert(schema.orders).values({
      id: orderId,
      userId: user.id,
      status: "paid",
      subtotal: totals.subtotal,
      discount: totals.discount,
      shippingFee: totals.shippingFee,
      total: payTotal,
      recipient: form.recipient,
      phone: form.phone,
      postcode: form.postcode,
      address: form.address,
      memo: form.memo || null,
      couponCode: totals.coupon?.code ?? null,
      couponDiscount: totals.coupon?.discount ?? 0,
      pointsUsed: points,
      pointsEarned: earnedPoints(payTotal),
    });
    await tx.insert(schema.orderItems).values(
      // flatMap으로 "없는 상품은 빈 배열(건너뜀), 있으면 한 줄"을 한 번에 처리한다. 품목에는 지금의 이름·가격을 함께 적는다.
      lines.flatMap((line) => {
        const product = findProduct(line.slug, catalog);
        if (!product) return [];
        return [
          {
            orderId,
            productSlug: product.slug,
            category: product.category,
            name: product.name.ko,
            unitPrice: product.price,
            salePrice: salePrice(product),
            quantity: line.quantity,
          },
        ];
      }),
    );
    await tx.insert(schema.payments).values({
      id: `pay-${orderId}`,
      orderId,
      userId: user.id,
      provider: mockGateway.name,
      method: form.method,
      status: "approved",
      amount: payTotal,
      cardLast4: charge.cardLast4,
      transactionKey: charge.transactionKey,
    });
    // 주문과 같은 트랜잭션에서 재고를 줄여, 주문이 저장되지 않으면 재고도 그대로 남는다.
    await changeStock(
      tx,
      lines.map((line) => ({ productSlug: line.slug, quantity: line.quantity })),
      -1,
    );
    return null;
  });
  if (conflict) return { ok: false, error: conflict };
  // 바뀐 재고가 상품 화면·관리 화면에 보이게 한다.
  for (const line of lines) revalidatePath(`/shop/products/${line.slug}`);
  revalidatePath("/admin/products");
  return { ok: true, orderId };
}
