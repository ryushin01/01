/**
 * 네 모서리에 꺾쇠가 있는 HUD 틀(쇼핑몰 첫 화면의 왼쪽 패널).
 */
import { Box, type BoxProps } from "@chakra-ui/react";

// 네 꺾쇠가 함께 쓰는 스타일. currentColor는 "지금 글자색"이라 틀에 color만 주면 꺾쇠 색도 따라 바뀐다.
const corner = {
  position: "absolute",
  width: "18px",
  height: "18px",
  borderColor: "currentColor",
  pointerEvents: "none",
} as const;

/**
 * `...props`로 나머지 속성을 그대로 Box에 넘겨, 쓰는 쪽이 maxW·color 같은 것을 자유롭게 줄 수 있다.
 */
export function HudFrame({ children, ...props }: BoxProps) {
  return (
    <Box position="relative" px={{ base: "6", md: "10" }} py={{ base: "8", md: "10" }} {...props}>
      {/* 꺾쇠 넷: 장식이라 보조기기에는 숨기고(aria-hidden), 두 변에만 테두리를 그려 ㄱ자 모양을 만든다. */}
      <Box
        aria-hidden="true"
        {...corner}
        top="0"
        left="0"
        borderTopWidth="2px"
        borderLeftWidth="2px"
      />
      <Box
        aria-hidden="true"
        {...corner}
        top="0"
        right="0"
        borderTopWidth="2px"
        borderRightWidth="2px"
      />
      <Box
        aria-hidden="true"
        {...corner}
        bottom="0"
        left="0"
        borderBottomWidth="2px"
        borderLeftWidth="2px"
      />
      <Box
        aria-hidden="true"
        {...corner}
        bottom="0"
        right="0"
        borderBottomWidth="2px"
        borderRightWidth="2px"
      />
      {children}
    </Box>
  );
}
