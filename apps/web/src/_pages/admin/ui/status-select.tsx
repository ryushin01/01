"use client";

import { Button, HStack, NativeSelect, Text, VisuallyHidden } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { useId, useState, useTransition } from "react";
import { ORDER_STATUSES, type OrderStatus } from "@/entities/order";
import { updateOrderStatus } from "../api/update-status";

export function StatusSelect({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const t = useTranslations("admin");
  const ts = useTranslations("orders.status");
  const [value, setValue] = useState<OrderStatus>(status);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const id = useId();
  return (
    <HStack gap="2">
      <VisuallyHidden asChild>
        <label htmlFor={id}>{t("changeStatus", { id: orderId })}</label>
      </VisuallyHidden>
      <NativeSelect.Root size="sm" width="36">
        <NativeSelect.Field
          id={id}
          value={value}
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
      <Text role="status" fontSize="xs" color="success" srOnly={!message}>
        {message}
      </Text>
    </HStack>
  );
}
