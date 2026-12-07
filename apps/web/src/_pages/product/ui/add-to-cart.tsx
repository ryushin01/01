"use client";

import { Box, Button, chakra, HStack, NativeSelect, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { cartActions, MAX_QUANTITY } from "@/entities/cart";
import { useStock } from "../model/use-stock";

/**
 * 수량 선택과 "장바구니 담기" 버튼. 담으면 아래에 안내와 장바구니로 가는 링크가 나타난다.
 */
export function AddToCart({
  slug,
  name,
  stock,
}: {
  slug: string;
  name: string;
  // 서버가 아는 재고. 공개 데모에서는 관리자가 고친 재고(데모 DB)로 덮어쓴다.
  stock: number;
}) {
  const t = useTranslations("product");
  // 재고가 0이면 담기 버튼을 잠근다.
  const disabled = useStock(slug, stock) === 0;
  // 고른 수량, 한 번이라도 담았는지
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  // label과 select를 잇는 고유 ID
  const selectId = useId();
  return (
    <Box>
      <HStack gap="3" align="end">
        <Box>
          {/* 네이티브 <select>와 <label>: 키보드·스크린 리더·모바일 선택 화면이 기본으로 동작한다. */}
          <chakra.label htmlFor={selectId} fontSize="sm" display="block" mb="1">
            {t("quantity")}
          </chakra.label>
          <NativeSelect.Root size="lg" width="24">
            <NativeSelect.Field
              id={selectId}
              value={quantity}
              onChange={(event) => setQuantity(Number(event.currentTarget.value))}
            >
              {Array.from({ length: MAX_QUANTITY }, (_, index) => index + 1).map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        </Box>
        <Button
          size="lg"
          flex="1"
          rounded="full"
          bg="accent.solid"
          color="accent.contrast"
          disabled={disabled}
          onClick={() => {
            cartActions.add(slug, quantity);
            setAdded(true);
          }}
        >
          {t("addToCart")}
        </Button>
      </HStack>
      {/* 담은 뒤의 안내. role="status" 상자를 미리 그려 두고(minH로 자리도 잡아 둠) 글만 넣어야 스크린 리더가 읽고, 화면도 밀리지 않는다. */}
      <Box role="status" mt="3" minH="6">
        {added ? (
          <Text>
            {t("added", { name })}{" "}
            <NextLink href="/cart" style={{ textDecoration: "underline" }}>
              {t("goCart")}
            </NextLink>
          </Text>
        ) : null}
      </Box>
    </Box>
  );
}
