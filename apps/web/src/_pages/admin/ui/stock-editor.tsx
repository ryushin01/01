"use client";

/**
 * 상품 표의 재고 칸: 숫자 입력칸 + 저장 버튼. 저장하면 상품 상세의 재고 표시·담기 버튼과 주문 재고 확인에 반영된다.
 */
import { Button, HStack, Input, Text, VisuallyHidden } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { isDemo } from "@/shared/config";
import { updateStock } from "../api/update-stock";
import { MAX_STOCK, parseStockInput } from "../model/stock-input";

export function StockEditor({ slug, name, stock }: { slug: string; name: string; stock: number }) {
  const t = useTranslations("admin.products");
  const router = useRouter();
  // 입력칸의 글자, 결과 안내(성공·실패), 저장 중인지
  const [value, setValue] = useState(String(stock));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const id = useId();
  const messageId = useId();
  const invalid = parseStockInput(slug, value) === null;

  function save() {
    startTransition(async () => {
      const result = await updateStock(slug, value);
      setMessage(
        result.ok
          ? { ok: true, text: t("stockSaved", { name, count: Number(value) }) }
          : { ok: false, text: t("stockInvalid", { max: MAX_STOCK }) },
      );
      // 서버 모드: 새 재고로 다시 그린 표를 받는다. 공개 데모는 데모 DB가 바뀌며 바로 다시 그려진다.
      if (result.ok && !isDemo) router.refresh();
    });
  }

  return (
    <HStack gap="2" justify="end">
      {/* 칸마다 이름이 다르게 들리도록 상품 이름을 넣은 레이블(눈에는 열 머리 "재고"가 대신한다) */}
      <VisuallyHidden asChild>
        <label htmlFor={id}>{t("stockLabel", { name })}</label>
      </VisuallyHidden>
      <Input
        id={id}
        type="number"
        inputMode="numeric"
        min={0}
        max={MAX_STOCK}
        step={1}
        size="sm"
        width="20"
        textAlign="end"
        value={value}
        aria-invalid={invalid || undefined}
        aria-describedby={message ? messageId : undefined}
        onChange={(event) => setValue(event.currentTarget.value)}
      />
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={pending || invalid || Number(value) === stock}
        aria-label={`${t("saveStock")} · ${name}`}
        onClick={save}
      >
        {t("saveStock")}
      </Button>
      {/* 결과 안내: 성공은 role="status", 실패는 role="alert". 안내가 없을 때는 자리를 숨긴다. */}
      <Text
        id={messageId}
        role={message?.ok === false ? "alert" : "status"}
        fontSize="xs"
        color={message?.ok === false ? "fg.error" : "success"}
        srOnly={!message}
      >
        {message?.text}
      </Text>
    </HStack>
  );
}
