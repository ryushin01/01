"use client";

/**
 * 주문서 폼: 배송 정보 → 결제 수단 → 쿠폰 → 금액 내역 → 동의 → 결제 버튼.
 * React Hook Form이 입력값·오류·제출 횟수를 관리하고, zod 스키마(checkoutFormSchema)가 규칙을 검사한다.
 */
import { Box, Button, chakra, Field, Fieldset, HStack, Input, Stack, Text } from "@chakra-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { type FieldPath, useForm } from "react-hook-form";
import { cartActions, useCart } from "@/entities/cart";
import { earnedPoints, maxUsablePoints, PAYMENT_METHODS } from "@/entities/order";
import { formatKrw } from "@/entities/product";
import { placeOrder } from "../api/place-order";
import { orderAmounts } from "../model/coupon";
import { type CheckoutForm as CheckoutValues, checkoutFormSchema } from "../model/schema";

// 스키마가 오류 메시지 자리에 적어 둔 키. 번역 파일(checkout.errors.*)에 있는 키만 문구로 바꾼다.
type ErrorKey =
  | "recipient"
  | "phone"
  | "postcode"
  | "address"
  | "cardNumber"
  | "cardExpiry"
  | "cardCvc"
  | "agree";
const ERROR_KEYS: readonly ErrorKey[] = [
  "recipient",
  "phone",
  "postcode",
  "address",
  "cardNumber",
  "cardExpiry",
  "cardCvc",
  "agree",
];

/**
 * 글자가 오류 키 가운데 하나인지 확인하는 타입 가드. 통과하면 TypeScript가 `t(`errors.${key}`)`를 허락한다.
 */
function isErrorKey(value: string | undefined): value is ErrorKey {
  return ERROR_KEYS.some((key) => key === value);
}

/**
 * defaultName: 받는 사람 칸에 미리 넣어 둘 이름(로그인한 사용자의 이름)
 * pointsBalance: 이 손님의 적립금 잔액(원)
 */
export function CheckoutForm({
  defaultName,
  pointsBalance,
}: {
  defaultName: string;
  pointsBalance: number;
}) {
  const t = useTranslations("checkout");
  // 금액 내역의 항목 이름(상품 금액·할인·배송비 등)은 장바구니 화면 문구를 같이 쓴다.
  const tCart = useTranslations("cart");
  const locale = useLocale();
  const router = useRouter();
  // 장바구니와 금액(브라우저 저장소). 결제 버튼에 금액을 보여 주는 데 쓴다. 실제 결제 금액은 서버가 다시 계산한다.
  const lines = useCart();
  // 쿠폰: 입력 중인 글자, 적용한 코드, 적용하지 못한 사유
  const [couponInput, setCouponInput] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [couponError, setCouponError] = useState<"unknown" | "minimum" | null>(null);
  // 적용한 쿠폰까지 반영한 금액. 쿠폰을 쓸 수 없게 됐으면(다른 탭에서 장바구니를 바꾼 경우 등) 쿠폰 없는 금액이다.
  const { amounts: totals } = orderAmounts(lines, couponCode);
  // 적립금: 입력값을 쓸 수 있는 최대 금액 안으로 맞춘다(쿠폰을 바꿔 금액이 줄어도 한도를 넘지 않게 렌더마다 다시 맞춘다).
  const [pointsInput, setPointsInput] = useState(0);
  const maxPoints = maxUsablePoints(pointsBalance, totals.total);
  const pointsUsed = Math.min(pointsInput, maxPoints);
  // 화면에 보이는 결제 금액(서버도 같은 값으로 다시 계산한다).
  const payTotal = totals.total - pointsUsed;

  // "적용" 버튼(또는 쿠폰 칸에서 Enter): 지금 장바구니로 쿠폰을 확인해 보고, 되면 적용한다.
  const applyCoupon = () => {
    const result = orderAmounts(lines, couponInput);
    if (result.ok) {
      setCouponCode(result.amounts.coupon?.code ?? "");
      setCouponError(null);
    } else {
      setCouponCode("");
      setCouponError(result.reason);
    }
  };
  // 서버가 돌려준 오류(결제 거절 등)와 결제 진행 중 여부
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // register: 입력칸 연결 · handleSubmit: 검사 통과 시 실행 · watch: 값 지켜보기 · errors: 칸별 오류 · submitCount: 제출을 누른 횟수
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, submitCount },
  } = useForm<CheckoutValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      recipient: defaultName,
      phone: "",
      postcode: "",
      address: "",
      memo: "",
      method: "card",
      cardNumber: "",
      cardExpiry: "",
      cardCvc: "",
      agree: false,
    },
  });
  // 결제 수단을 지켜본다. 카드일 때만 카드 칸을 보여 준다.
  const method = watch("method");

  // 칸 이름으로 그 칸의 오류 문구를 얻는다.
  const message = (name: FieldPath<CheckoutValues>) => {
    const key = errors[name]?.message;
    return isErrorKey(key) ? t(`errors.${key}`) : undefined;
  };
  // 오류가 난 칸의 수(위쪽 요약에 "입력 3곳을 확인해 주세요"로 보여 준다)
  const errorCount = Object.keys(errors).length;

  // 제출: 검사를 통과하면 주문을 만든다(서버 모드는 Server Action, 데모는 브라우저 데모 DB. import는 같다).
  const onSubmit = handleSubmit((form) => {
    setServerError(null);
    startTransition(async () => {
      const result = await placeOrder({
        form,
        lines,
        coupon: couponCode || undefined,
        points: pointsUsed,
      });
      // 성공: 장바구니를 비우고 주문 상세로. `?paid=1`은 "방금 결제했다"는 표시라 상세 화면이 완료 안내를 보여 준다.
      if (result.ok) {
        cartActions.clear();
        router.push(`/orders/${result.orderId}?paid=1`);
        return;
      }
      // 실패: 로그인이 풀렸으면 로그인 화면으로, 그 밖에는 사유에 맞는 안내
      if (result.error === "auth") router.push("/login?next=/checkout");
      else if (result.error === "declined") setServerError(t("declined"));
      else if (result.error === "empty") setServerError(t("emptyCart"));
      else if (result.error === "stock") setServerError(t("outOfStock"));
      else if (result.error === "coupon") setServerError(t("coupon.errors.unknown"));
      else if (result.error === "points") setServerError(t("points.error"));
      else if (result.error === "couponUsed") setServerError(t("coupon.errors.used"));
      else setServerError(t("errorSummary", { count: 1 }));
    });
  });

  // 장바구니가 비었으면 폼 대신 안내만(결제 뒤 뒤로 가기로 돌아온 경우 등)
  if (totals.count === 0) {
    return <Text role="status">{t("emptyCart")}</Text>;
  }

  return (
    // noValidate: 브라우저 기본 검사 말풍선 대신 우리 검사와 문구를 쓴다.
    <chakra.form onSubmit={onSubmit} noValidate display="grid" gap="8">
      {/* 오류 요약: 제출을 한 번이라도 누른 뒤에만 보인다. role="alert"라 나타나면 바로 읽힌다. */}
      {submitCount > 0 && errorCount > 0 ? (
        <Box role="alert" borderWidth="1px" borderColor="danger" rounded="md" p="4" color="danger">
          {t("errorSummary", { count: errorCount })}
        </Box>
      ) : null}
      {serverError ? (
        <Box role="alert" borderWidth="1px" borderColor="danger" rounded="md" p="4" color="danger">
          {serverError}
        </Box>
      ) : null}

      {/* <fieldset>/<legend>: 관련 입력칸을 묶고 묶음의 이름을 준다("배송 정보"). 스크린 리더가 칸마다 묶음 이름을 함께 읽는다. */}
      <Fieldset.Root>
        <Fieldset.Legend fontSize="lg" fontWeight="700" mb="3">
          {t("shippingTitle")}
        </Fieldset.Legend>
        <Stack gap="4">
          {/* Field.Root가 레이블 연결, aria-invalid, 오류 문구의 aria-describedby 연결을 맡는다. required는 필수 표시 */}
          <Field.Root invalid={Boolean(errors.recipient)} required>
            <Field.Label>{t("recipient")}</Field.Label>
            <Input autoComplete="name" {...register("recipient")} />
            <Field.ErrorText>{message("recipient")}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={Boolean(errors.phone)} required>
            <Field.Label>{t("phone")}</Field.Label>
            {/* type·inputMode: 모바일에서 알맞은 자판(전화번호·숫자)이 뜬다. autoComplete: 저장된 값을 채울 수 있게 칸의 뜻을 알린다. */}
            <Input type="tel" inputMode="tel" autoComplete="tel" {...register("phone")} />
            <Field.HelperText>{t("phoneHint")}</Field.HelperText>
            <Field.ErrorText>{message("phone")}</Field.ErrorText>
          </Field.Root>
          <HStack align="start" gap="4" flexWrap={{ base: "wrap", md: "nowrap" }}>
            <Field.Root invalid={Boolean(errors.postcode)} required maxW={{ md: "40" }}>
              <Field.Label>{t("postcode")}</Field.Label>
              <Input inputMode="numeric" autoComplete="postal-code" {...register("postcode")} />
              <Field.ErrorText>{message("postcode")}</Field.ErrorText>
            </Field.Root>
            <Field.Root invalid={Boolean(errors.address)} required>
              <Field.Label>{t("address")}</Field.Label>
              <Input autoComplete="street-address" {...register("address")} />
              <Field.ErrorText>{message("address")}</Field.ErrorText>
            </Field.Root>
          </HStack>
          <Field.Root>
            <Field.Label>{t("memo")}</Field.Label>
            <Input {...register("memo")} />
          </Field.Root>
        </Stack>
      </Fieldset.Root>

      <Fieldset.Root>
        <Fieldset.Legend fontSize="lg" fontWeight="700" mb="3">
          {t("paymentTitle")}
        </Fieldset.Legend>
        <HStack gap="3" wrap="wrap">
          {/* 결제 수단: 네이티브 라디오 버튼을 label로 감싼다. 글자를 눌러도 선택되고 방향키로 옮겨 다닐 수 있다. */}
          {PAYMENT_METHODS.map((value) => (
            <chakra.label
              key={value}
              display="flex"
              alignItems="center"
              gap="2"
              borderWidth="1px"
              borderColor={method === value ? "accent.solid" : "border"}
              rounded="md"
              px="4"
              minH="11"
              cursor="pointer"
            >
              <chakra.input
                type="radio"
                value={value}
                // 같은 이름("method")으로 등록한 라디오 셋 가운데 고른 것의 value가 폼 값이 된다.
                {...register("method")}
                accentColor="var(--chakra-colors-accent-solid)"
                w="4"
                h="4"
              />
              {t(`methods.${value}`)}
            </chakra.label>
          ))}
        </HStack>
        <Text mt="3" fontSize="sm" color="fg.muted" id="test-card-hint">
          {t("testHint")}
        </Text>
        {/* 카드일 때만 카드 칸을 그린다. 스키마도 카드일 때만 이 칸들을 검사한다. */}
        {method === "card" ? (
          <Stack gap="4" mt="4">
            <Field.Root invalid={Boolean(errors.cardNumber)} required>
              <Field.Label>{t("cardNumber")}</Field.Label>
              <Input
                inputMode="numeric"
                autoComplete="cc-number"
                placeholder="4242 4242 4242 4242"
                {...register("cardNumber")}
              />
              <Field.ErrorText>{message("cardNumber")}</Field.ErrorText>
            </Field.Root>
            <HStack gap="4" align="start">
              <Field.Root invalid={Boolean(errors.cardExpiry)} required>
                <Field.Label>{t("cardExpiry")}</Field.Label>
                <Input autoComplete="cc-exp" placeholder="12/30" {...register("cardExpiry")} />
                <Field.ErrorText>{message("cardExpiry")}</Field.ErrorText>
              </Field.Root>
              <Field.Root invalid={Boolean(errors.cardCvc)} required>
                <Field.Label>{t("cardCvc")}</Field.Label>
                <Input inputMode="numeric" autoComplete="cc-csc" {...register("cardCvc")} />
                <Field.ErrorText>{message("cardCvc")}</Field.ErrorText>
              </Field.Root>
            </HStack>
          </Stack>
        ) : null}
      </Fieldset.Root>

      {/* 쿠폰: 주문서 검사(React Hook Form)와 따로 둔다. 쿠폰이 없어도 주문할 수 있다. */}
      <Fieldset.Root>
        <Fieldset.Legend fontSize="lg" fontWeight="700" mb="3">
          {t("coupon.title")}
        </Fieldset.Legend>
        <Field.Root invalid={couponError !== null}>
          <Field.Label>{t("coupon.code")}</Field.Label>
          <HStack gap="3" align="start">
            <Input
              value={couponInput}
              maxLength={20}
              autoComplete="off"
              autoCapitalize="characters"
              onChange={(event) => setCouponInput(event.target.value)}
              // 쿠폰 칸의 Enter는 주문서 제출이 아니라 쿠폰 적용이다.
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                applyCoupon();
              }}
            />
            <Button type="button" variant="outline" minH="11" onClick={applyCoupon}>
              {t("coupon.apply")}
            </Button>
          </HStack>
          <Field.HelperText>{t("coupon.hint")}</Field.HelperText>
          <Field.ErrorText>
            {couponError ? t(`coupon.errors.${couponError}`) : null}
          </Field.ErrorText>
        </Field.Root>
        {/* 적용 결과는 화면 전환 없이 바뀌므로 role="status"로 알린다. */}
        <HStack role="status" mt="3" gap="3" minH="11">
          {totals.coupon ? (
            <>
              <Text fontWeight="600">
                {t("coupon.applied", {
                  code: totals.coupon.code,
                  amount: formatKrw(totals.coupon.discount, locale),
                })}
              </Text>
              <Button
                type="button"
                size="sm"
                minH="11"
                variant="ghost"
                onClick={() => {
                  setCouponCode("");
                  setCouponInput("");
                }}
              >
                {t("coupon.remove")}
              </Button>
            </>
          ) : null}
        </HStack>
      </Fieldset.Root>

      {/* 적립금: 쿠폰과 같이 주문서 검사와 따로 둔다. 잔액이 없으면 안내만 보인다. */}
      <Fieldset.Root>
        <Fieldset.Legend fontSize="lg" fontWeight="700" mb="3">
          {t("points.title")}
        </Fieldset.Legend>
        <Field.Root>
          <Field.Label>{t("points.label")}</Field.Label>
          <HStack gap="3" align="start">
            <Input
              type="number"
              inputMode="numeric"
              min={0}
              max={maxPoints}
              step={1}
              disabled={maxPoints === 0}
              value={pointsUsed === 0 ? "" : String(pointsUsed)}
              onChange={(event) => {
                // 소수·음수·빈 칸은 0으로 보고, 한도 안으로 맞추는 일은 렌더에서 한다.
                const next = Math.floor(Number(event.target.value));
                setPointsInput(Number.isFinite(next) && next > 0 ? next : 0);
              }}
            />
            <Button
              type="button"
              variant="outline"
              minH="11"
              disabled={maxPoints === 0}
              onClick={() => setPointsInput(maxPoints)}
            >
              {t("points.useAll")}
            </Button>
          </HStack>
          <Field.HelperText>
            {t("points.hint", {
              balance: formatKrw(pointsBalance, locale),
              max: formatKrw(maxPoints, locale),
            })}
          </Field.HelperText>
        </Field.Root>
      </Fieldset.Root>

      {/* 금액 내역: 장바구니 화면과 같은 <dl>(항목 이름 dt - 금액 dd). 쿠폰을 적용하면 바로 바뀐다. */}
      <Box as="section" aria-labelledby="checkout-summary" display="grid" gap="3">
        <Text as="h2" id="checkout-summary" fontSize="lg" fontWeight="700">
          {t("summary")}
        </Text>
        <Box as="dl" display="grid" gridTemplateColumns="1fr auto" rowGap="2">
          <dt>{tCart("subtotal")}</dt>
          <Text as="dd" textAlign="end">
            {formatKrw(totals.subtotal, locale)}
          </Text>
          {/* discount에는 쿠폰 할인도 들어 있어, 상품 할인은 쿠폰 할인을 뺀 값이다. */}
          <dt>{t("productDiscount")}</dt>
          <Text as="dd" textAlign="end" color="accent.fg">
            −{formatKrw(totals.discount - (totals.coupon?.discount ?? 0), locale)}
          </Text>
          {totals.coupon ? (
            <>
              <dt>{t("couponDiscount", { code: totals.coupon.code })}</dt>
              <Text as="dd" textAlign="end" color="accent.fg">
                −{formatKrw(totals.coupon.discount, locale)}
              </Text>
            </>
          ) : null}
          <dt>{tCart("shipping")}</dt>
          <Text as="dd" textAlign="end">
            {totals.shippingFee === 0 ? tCart("free") : formatKrw(totals.shippingFee, locale)}
          </Text>
          {pointsUsed > 0 ? (
            <>
              <dt>{t("points.used")}</dt>
              <Text as="dd" textAlign="end" color="accent.fg">
                −{formatKrw(pointsUsed, locale)}
              </Text>
            </>
          ) : null}
          <Text as="dt" fontWeight="800" pt="2" borderTopWidth="1px">
            {t("payTotal")}
          </Text>
          <Text as="dd" textAlign="end" fontWeight="800" pt="2" borderTopWidth="1px">
            {formatKrw(payTotal, locale)}
          </Text>
          <dt>{t("points.earn")}</dt>
          <Text as="dd" textAlign="end">
            {formatKrw(earnedPoints(payTotal), locale)}
          </Text>
        </Box>
      </Box>

      {/* 동의 체크박스는 Chakra Field가 아닌 네이티브 input이라 aria-invalid·aria-describedby를 직접 잇는다. */}
      <Field.Root invalid={Boolean(errors.agree)} required>
        <chakra.label display="flex" alignItems="center" gap="3" minH="11" cursor="pointer">
          <chakra.input
            type="checkbox"
            w="5"
            h="5"
            accentColor="var(--chakra-colors-accent-solid)"
            aria-invalid={errors.agree ? true : undefined}
            aria-describedby={errors.agree ? "agree-error" : undefined}
            {...register("agree")}
          />
          {t("agree")}
        </chakra.label>
        {errors.agree ? (
          <Text id="agree-error" color="danger" fontSize="sm">
            {message("agree")}
          </Text>
        ) : null}
      </Field.Root>

      <Button
        type="submit"
        size="xl"
        bg="accent.solid"
        color="accent.contrast"
        // loading: 결제 중에는 버튼이 잠기고 "결제 중…" 문구가 보인다(두 번 눌러 두 번 결제되는 일을 막는다).
        loading={pending}
        loadingText={t("paying")}
        rounded="full"
      >
        {t("pay", { amount: formatKrw(payTotal, locale) })}
      </Button>
    </chakra.form>
  );
}
