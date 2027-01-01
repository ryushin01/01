"use client";

import { Button } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { cartActions } from "@/entities/cart";
import { demoActions } from "@/shared/demo";

/**
 * 데모 데이터(계정·로그인·주문·장바구니)를 처음 상태로 되돌리고 화면을 다시 읽는다.
 * 새로 고침까지 하는 까닭: 화면 곳곳이 들고 있는 상태(폼 입력 등)까지 한 번에 비우는 가장 확실한 방법이다.
 */
export function DemoReset() {
  const t = useTranslations("common.demo");
  return (
    <Button
      size="xs"
      variant="outline"
      color="fg"
      borderColor="accent.solid"
      minH="8"
      flexShrink={0}
      onClick={() => {
        demoActions.reset();
        cartActions.clear();
        window.location.reload();
      }}
    >
      {t("reset")}
    </Button>
  );
}
