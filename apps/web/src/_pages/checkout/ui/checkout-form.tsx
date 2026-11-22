"use client";

import { Box, Button, chakra, Field, Fieldset, HStack, Input, Stack, Text } from "@chakra-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { type FieldPath, useForm } from "react-hook-form";
import { cartActions, cartTotals, useCart } from "@/entities/cart";
import { PAYMENT_METHODS } from "@/entities/order";
import { formatKrw } from "@/entities/product";
import { placeOrder } from "../api/place-order";
import { type CheckoutForm as CheckoutValues, checkoutFormSchema } from "../model/schema";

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

function isErrorKey(value: string | undefined): value is ErrorKey {
  return ERROR_KEYS.some((key) => key === value);
}

export function CheckoutForm({ defaultName }: { defaultName: string }) {
  const t = useTranslations("checkout");
  const locale = useLocale();
  const router = useRouter();
  const lines = useCart();
  const totals = cartTotals(lines);
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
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
  const method = watch("method");

  const message = (name: FieldPath<CheckoutValues>) => {
    const key = errors[name]?.message;
    return isErrorKey(key) ? t(`errors.${key}`) : undefined;
  };
  const errorCount = Object.keys(errors).length;

  const onSubmit = handleSubmit((form) => {
    setServerError(null);
    startTransition(async () => {
      const result = await placeOrder({ form, lines });
      if (result.ok) {
        cartActions.clear();
        router.push(`/orders/${result.orderId}?paid=1`);
        return;
      }
      if (result.error === "auth") router.push("/login?next=/checkout");
      else if (result.error === "declined") setServerError(t("declined"));
      else if (result.error === "empty") setServerError(t("emptyCart"));
      else setServerError(t("errorSummary", { count: 1 }));
    });
  });

  if (totals.count === 0) {
    return <Text role="status">{t("emptyCart")}</Text>;
  }

  return (
    <chakra.form onSubmit={onSubmit} noValidate display="grid" gap="8">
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

      <Fieldset.Root>
        <Fieldset.Legend fontSize="lg" fontWeight="700" mb="3">
          {t("shippingTitle")}
        </Fieldset.Legend>
        <Stack gap="4">
          <Field.Root invalid={Boolean(errors.recipient)} required>
            <Field.Label>{t("recipient")}</Field.Label>
            <Input autoComplete="name" {...register("recipient")} />
            <Field.ErrorText>{message("recipient")}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={Boolean(errors.phone)} required>
            <Field.Label>{t("phone")}</Field.Label>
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
        loading={pending}
        loadingText={t("paying")}
        rounded="full"
      >
        {t("pay", { amount: formatKrw(totals.total, locale) })}
      </Button>
    </chakra.form>
  );
}
