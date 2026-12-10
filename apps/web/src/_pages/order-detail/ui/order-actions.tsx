"use client";

/**
 * 주문 상세의 "주문 취소" / "교환·반품 신청" 버튼. 지금 상태에서 할 수 있는 것만 보여 준다.
 * 잘못 누르는 것을 막으려고 한 번 더 묻는다(누르면 확인 문구와 "취소하기"·"그대로 두기"가 나온다).
 */
import { Box, Button, HStack, Stack, Text } from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import type { OrderStatus } from "@/entities/order";
import { isDemo } from "@/shared/config";
import { requestOrderChange } from "../api/request-change";
import { allowedChange, type ChangeResult, type OrderChange } from "../model/change";

export function OrderActions({ orderId, status }: { orderId: string; status: OrderStatus }) {
  const t = useTranslations("orders.change");
  const router = useRouter();
  // asking: 확인 문구를 보이는 중인지, result: 마지막 요청의 결과(안내 문구용)
  const [asking, setAsking] = useState(false);
  const [result, setResult] = useState<(ChangeResult & { change: OrderChange }) | null>(null);
  const [pending, startTransition] = useTransition();
  const change = allowedChange(status);

  function confirm(action: OrderChange) {
    startTransition(async () => {
      const response = await requestOrderChange(orderId, action);
      setResult({ ...response, change: action });
      setAsking(false);
      // 서버 모드: 서버가 새 상태로 다시 그린 화면을 받는다(이 컴포넌트의 상태는 유지된다).
      // 공개 데모는 데모 DB가 바뀌며 바로 다시 그려지므로 새로 고치지 않는다(새로 고치면 화면이 다시 붙어 안내 문구가 사라진다).
      if (response.ok && !isDemo) router.refresh();
    });
  }

  return (
    <Stack gap="3">
      {change ? (
        <Box borderWidth="1px" borderColor="border" rounded="md" p="4">
          <Text fontSize="sm" color="fg.muted" mb="3">
            {t("hint")}
          </Text>
          {asking ? (
            // 확인 단계: 무엇을 하려는지 다시 알려 주고 두 버튼을 준다.
            <Stack gap="3">
              <Text fontWeight="700">
                {t(change === "cancel" ? "cancelConfirm" : "returnConfirm")}
              </Text>
              <HStack gap="2" wrap="wrap">
                <Button
                  type="button"
                  rounded="full"
                  bg="accent.solid"
                  color="accent.contrast"
                  loading={pending}
                  onClick={() => confirm(change)}
                >
                  {t(change === "cancel" ? "cancelYes" : "returnYes")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  rounded="full"
                  onClick={() => setAsking(false)}
                >
                  {t("keep")}
                </Button>
              </HStack>
            </Stack>
          ) : (
            <Button type="button" variant="outline" rounded="full" onClick={() => setAsking(true)}>
              {t(change)}
            </Button>
          )}
        </Box>
      ) : null}
      {/* 결과 안내. 성공은 role="status"(조용히 읽음), 실패는 role="alert"(바로 읽음) */}
      {result ? (
        <Text role={result.ok ? "status" : "alert"} color={result.ok ? "success" : "fg.error"}>
          {result.ok
            ? t(result.change === "cancel" ? "cancelDone" : "returnDone")
            : t(result.reason === "points" ? "pointsSpent" : "failed")}
        </Text>
      ) : null}
    </Stack>
  );
}
