import { Box, HStack, Text } from "@chakra-ui/react";
import Image from "next/image";

/** 01 로고: RAON의 왕관 아이콘 + "01" 워드마크 */
export function Logo({ size = 28, withText = true }: { size?: number; withText?: boolean }) {
  return (
    <HStack gap="2.5" align="center">
      <Image src="/logo-crown.png" alt="" width={size} height={size} aria-hidden="true" />
      {withText ? (
        <Text as="span" fontWeight="800" letterSpacing="0.32em" fontSize="lg" lineHeight="1">
          01
          <Box as="span" srOnly>
            {" "}
            ZERO ONE
          </Box>
        </Text>
      ) : null}
    </HStack>
  );
}
