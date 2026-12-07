"use client";

import { Button, HStack, NativeSelect, Text, VisuallyHidden } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { ORDER_STATUSES, type OrderStatus } from "@/entities/order";
import { updateOrderStatus } from "../api/update-status";

/**
 * 주문 상태를 고르고 저장하는 조각(주문 표의 한 칸).
 */
export function StatusSelect({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const t = useTranslations("admin");
  const ts = useTranslations("orders.status");
  // 고른 값(아직 저장 전), 저장 결과 안내 문구, 저장 중 여부
  const [value, setValue] = useState<OrderStatus>(status);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  // useId: 서버와 브라우저에서 같은 값이 나오는 고유 ID. label의 htmlFor와 select의 id를 잇는 데 쓴다.
  const id = useId();
  return (
    <HStack gap="2">
      {/* 눈에는 안 보이지만 스크린 리더는 "주문 ord-0001 상태 바꾸기"처럼 어느 주문의 선택 상자인지 읽는다. */}
      <VisuallyHidden asChild>
        <label htmlFor={id}>{t("changeStatus", { id: orderId })}</label>
      </VisuallyHidden>
      <NativeSelect.Root size="sm" width="36">
        <NativeSelect.Field
          id={id}
          value={value}
          // 선택 상자의 값은 그냥 글자(string)다. 허용 목록에서 찾아 OrderStatus 타입으로 좁힌다(`as` 단언 없이).
          onChange={(event) => {
            const next = ORDER_STATUSES.find((item) => item === event.currentTarget.value);
            if (next) setValue(next);
          }}
        >
          {ORDER_STATUSES.map((item) => (
            <option key={item} value={item}>
              {ts(item)}
            </option>
          ))}
        </NativeSelect.Field>
        <NativeSelect.Indicator />
      </NativeSelect.Root>
      <Button
        size="sm"
        variant="outline"
        // 저장 중이거나 값이 그대로면 버튼을 잠근다.
        // 표에 "저장" 버튼이 여러 개라 aria-label에 주문 번호를 붙여 구분한다.
        disabled={pending || value === status}
        aria-label={`${t("save")} · ${orderId}`}
        onClick={() =>
          startTransition(async () => {
            const result = await updateOrderStatus({ orderId, status: value });
            setMessage(result.ok ? t("saved", { id: orderId, status: ts(value) }) : "");
          })
        }
      >
        {t("save")}
      </Button>
      {/* 저장 결과. role="status"라 바뀌면 읽어 준다. 문구가 없을 때는 자리를 차지하지 않게 숨긴다. */}
      <Text role="status" fontSize="xs" color="success" srOnly={!message}>
        {message}
      </Text>
    </HStack>
  );
}
