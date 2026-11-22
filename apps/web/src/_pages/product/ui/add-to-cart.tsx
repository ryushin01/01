"use client";

import { Box, Button, chakra, HStack, NativeSelect, Text } from "@chakra-ui/react";
import NextLink from "next/link";
import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { cartActions, MAX_QUANTITY } from "@/entities/cart";

export function AddToCart({
  slug,
  name,
  disabled,
}: {
  slug: string;
  name: string;
  disabled?: boolean;
}) {
  const t = useTranslations("product");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const selectId = useId();
  return (
    <Box>
      <HStack gap="3" align="end">
        <Box>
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
