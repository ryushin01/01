import { HStack, Text } from "@chakra-ui/react";
import Image from "next/image";

/** 01 로고: 빨간 원형 "1" 심벌(대체 텍스트 "01") + 워드마크 */
export function Logo({ size = 32, withText = true }: { size?: number; withText?: boolean }) {
  return (
    <HStack gap="2.5" align="center">
      <Image src="/brand/logo.svg" alt="01" width={size} height={size} priority />
      {withText ? (
        <Text
          as="span"
          aria-hidden="true"
          fontWeight="800"
          letterSpacing="0.32em"
          fontSize="lg"
          lineHeight="1"
        >
          01
        </Text>
      ) : null}
    </HStack>
  );
}
