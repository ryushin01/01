/**
 * 정적 데모용 주문 만들기(빌드가 place-order.ts 대신 고른다).
 * 서버 버전과 같은 순서를 지킨다: 로그인 확인 → 입력 검사 → 상품 목록으로 금액 재계산 → 시험 결제 → 승인 뒤에만 주문 저장.
 * 주문은 이 브라우저의 데모 DB(localStorage)에만 남는다. 같은 이름·같은 결과 모양이라 주문서 화면은 차이를 모른다.
 */
import { editedCatalog, findProduct, salePrice } from "@01/catalog";
import { earnedPoints, maxUsablePoints, pointsBalance } from "@/entities/order";
import { demoActions, demoSessionUser, readDemoDb } from "@/shared/demo";
import { couponUsedBy, orderAmounts } from "../model/coupon";
import { mockGateway } from "../model/payment";
import { newOrderId, type PlaceOrderResult, placeOrderSchema } from "../model/schema";
import { shortOfStock, stockFinder } from "../model/stock";

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const user = demoSessionUser();
  if (!user) return { ok: false, error: "auth" };
  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { form, lines, coupon, points = 0 } = parsed.data;
  // 금액 재계산(쿠폰 포함). 쓸 수 없는 쿠폰이면 거절
  // 관리자가 고친 이름·정가(이 브라우저의 데모 DB)를 얹은 목록으로 계산한다.
  const catalog = editedCatalog(readDemoDb().edits);
  const priced = orderAmounts(lines, coupon, catalog);
  if (!priced.ok) return { ok: false, error: "coupon" };
  const totals = priced.amounts;
  if (totals.count === 0) return { ok: false, error: "empty" };
  // 쿠폰은 손님마다 한 번만(취소한 주문의 쿠폰은 다시 쓸 수 있다)
  if (totals.coupon && couponUsedBy(readDemoDb().orders, user.id, totals.coupon.code)) {
    return { ok: false, error: "couponUsed" };
  }
  // 적립금: 잔액과 최소 결제 금액 안에서만 쓴다. 실제 결제 금액은 적립금을 뺀 값이다.
  if (points > maxUsablePoints(pointsBalance(readDemoDb().orders, user.id), totals.total)) {
    return { ok: false, error: "points" };
  }
  const payTotal = totals.total - points;
  // 재고보다 많이 담았으면 결제를 시도하기 전에 막는다(화면의 품절 표시는 믿지 않는다).
  // 관리자가 고친 재고(이 브라우저의 데모 DB)가 있으면 그 값으로 본다.
  if (shortOfStock(lines, stockFinder(readDemoDb().stock)).length > 0) {
    return { ok: false, error: "stock" };
  }

  const orderId = newOrderId();
  const charge = await mockGateway.charge({
    orderId,
    amount: payTotal,
    method: form.method,
    cardNumber: form.cardNumber,
  });
  // 데모는 거절 기록을 남기지 않는다(관리 화면이 승인된 주문만 보여 준다).
  if (charge.status === "declined") return { ok: false, error: "declined" };

  demoActions.addOrder({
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
    createdAt: new Date().toISOString(),
    items: lines.flatMap((line, index) => {
      const product = findProduct(line.slug, catalog);
      if (!product) return [];
      return [
        {
          id: index + 1,
          productSlug: product.slug,
          category: product.category,
          name: product.name.ko,
          unitPrice: product.price,
          salePrice: salePrice(product),
          quantity: line.quantity,
        },
      ];
    }),
    payment: {
      id: `pay-${orderId}`,
      provider: mockGateway.name,
      method: form.method,
      amount: payTotal,
      cardLast4: charge.cardLast4,
      transactionKey: charge.transactionKey,
    },
  });
  return { ok: true, orderId };
}
