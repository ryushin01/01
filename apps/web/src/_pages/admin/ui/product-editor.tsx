"use client";

/**
 * 상품 표의 이름·정가 고치기: 입력칸 둘과 저장 버튼. 잘못 적으면 저장하지 않고 그 칸 아래에 까닭을 보여 준다.
 */
import { Button, chakra, HStack, Input, Stack, Text, VisuallyHidden } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { type FormEvent, useId, useRef, useState, useTransition } from "react";
import { isDemo } from "@/shared/config";
import { updateProduct } from "../api/update-product";
import { MAX_NAME, MAX_PRICE, type ProductField, parseProductInput } from "../model/product-input";

export function ProductEditor({
  slug,
  name,
  price,
}: {
  slug: string;
  // 지금 이름(한국어)과 정가
  name: string;
  price: number;
}) {
  const t = useTranslations("admin.products");
  const router = useRouter();
  const [errors, setErrors] = useState<readonly ProductField[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const nameRef = useRef<HTMLInputElement>(null);
  const priceRef = useRef<HTMLInputElement>(null);
  const id = useId();

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextName = nameRef.current?.value ?? "";
    const nextPrice = priceRef.current?.value ?? "";
    const input = parseProductInput(slug, nextName, nextPrice);
    setMessage(null);
    if (!input.ok) {
      setErrors(input.errors);
      // 처음 틀린 칸으로 초점을 옮긴다.
      (input.errors[0] === "name" ? nameRef : priceRef).current?.focus();
      return;
    }
    setErrors([]);
    startTransition(async () => {
      const result = await updateProduct(slug, input.name, input.price);
      setMessage({
        ok: result.ok,
        text: result.ok ? t("productSaved", { name: input.name }) : t("productFailed"),
      });
      // 서버 모드: 고친 값으로 다시 그린 화면을 받는다. 공개 데모는 데모 DB가 바뀌며 바로 다시 그려진다.
      if (result.ok && !isDemo) router.refresh();
    });
  }

  const invalid = (field: ProductField) => errors.includes(field);
  return (
    <chakra.form onSubmit={save} noValidate mt="2">
      <HStack gap="2" align="start">
        <Stack gap="1" minW="44" flex="1">
          {/* 칸마다 이름이 다르게 들리도록 상품 이름을 넣은 레이블 */}
          <VisuallyHidden asChild>
            <label htmlFor={`${id}-name`}>{t("nameLabel", { name })}</label>
          </VisuallyHidden>
          {/* key: 초기화 등으로 지금 값이 바뀌면 입력칸을 새 값으로 다시 만든다. */}
          <Input
            key={name}
            ref={nameRef}
            id={`${id}-name`}
            size="sm"
            defaultValue={name}
            maxLength={MAX_NAME}
            autoComplete="off"
            aria-invalid={invalid("name") || undefined}
            aria-describedby={invalid("name") ? `${id}-name-error` : undefined}
          />
          {invalid("name") ? (
            <Text id={`${id}-name-error`} role="alert" fontSize="xs" color="fg.error">
              {t("nameInvalid", { max: MAX_NAME })}
            </Text>
          ) : null}
        </Stack>
        <Stack gap="1" w="32">
          <VisuallyHidden asChild>
            <label htmlFor={`${id}-price`}>{t("priceLabel", { name })}</label>
          </VisuallyHidden>
          {/* type="number"는 글자를 넣으면 값이 빈 글자로 와 까닭을 알려 줄 수 없어, 숫자 자판만 띄우는 글자 칸으로 둔다. */}
          <Input
            key={price}
            ref={priceRef}
            id={`${id}-price`}
            size="sm"
            inputMode="numeric"
            textAlign="end"
            defaultValue={price}
            autoComplete="off"
            aria-invalid={invalid("price") || undefined}
            aria-describedby={invalid("price") ? `${id}-price-error` : undefined}
          />
          {invalid("price") ? (
            <Text id={`${id}-price-error`} role="alert" fontSize="xs" color="fg.error">
              {t("priceInvalid", { max: MAX_PRICE })}
            </Text>
          ) : null}
        </Stack>
        <Button
          type="submit"
          size="sm"
          variant="outline"
          disabled={pending}
          aria-label={t("saveProductLabel", { name })}
        >
          {t("saveStock")}
        </Button>
      </HStack>
      <Text
        role={message?.ok === false ? "alert" : "status"}
        fontSize="xs"
        color={message?.ok === false ? "fg.error" : "success"}
        srOnly={!message}
      >
        {message?.text}
      </Text>
    </chakra.form>
  );
}
