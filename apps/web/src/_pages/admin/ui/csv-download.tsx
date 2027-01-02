"use client";

/**
 * 주문 목록을 CSV 파일로 내려받는 버튼. 서버 없이 브라우저에서 파일을 만든다(공개 데모에서도 된다).
 */
import { Button, HStack, Text } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { ORDER_STATUSES } from "@/entities/order";
import { type CsvOrder, ordersCsv } from "../model/csv";

export function CsvDownload({ orders, days }: { orders: readonly CsvOrder[]; days: number }) {
  const t = useTranslations("admin");
  const to = useTranslations("orders");
  const [done, setDone] = useState<number | null>(null);

  function download() {
    const csv = ordersCsv(
      orders,
      [to("number"), to("date"), t("customer"), to("total"), t("status")],
      // 아는 상태면 화면 언어의 이름으로, 모르는 값이면 그대로 적는다.
      (status) => {
        const known = ORDER_STATUSES.find((item) => item === status);
        return known ? to(`status.${known}`) : status;
      },
    );
    // Blob: 메모리 안의 파일. 그 파일을 가리키는 임시 주소를 만들어 링크로 누르게 하면 브라우저가 내려받는다.
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `01-orders-${days}d-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    // 내려받기가 시작된 뒤에는 임시 주소가 필요 없으므로 풀어 준다(메모리 정리).
    setTimeout(() => URL.revokeObjectURL(url), 0);
    setDone(orders.length);
  }

  return (
    <HStack gap="3" wrap="wrap">
      <Button type="button" variant="outline" rounded="full" bg="bg.panel" onClick={download}>
        {t("csv")}
      </Button>
      {/* role="status": 내려받기를 눌렀다는 결과를 화면 낭독기가 읽어 준다. */}
      <Text role="status" fontSize="sm" color="fg.muted">
        {done === null ? null : t("csvDone", { count: done })}
      </Text>
    </HStack>
  );
}
