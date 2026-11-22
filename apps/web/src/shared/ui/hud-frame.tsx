import { Box, type BoxProps } from "@chakra-ui/react";

const corner = {
  position: "absolute",
  width: "18px",
  height: "18px",
  borderColor: "currentColor",
  pointerEvents: "none",
} as const;

/** 네 모서리에 꺾쇠가 있는 HUD 틀(windowtomars·astral frontier의 화면 구성) */
export function HudFrame({ children, ...props }: BoxProps) {
  return (
    <Box position="relative" px={{ base: "6", md: "10" }} py={{ base: "8", md: "10" }} {...props}>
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
