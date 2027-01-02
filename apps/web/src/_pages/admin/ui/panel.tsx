/**
 * 관리 화면의 내용을 담는 판: 네 모서리 꺾쇠가 있는 불투명한 바탕(숫자와 표가 별 위에서도 읽히게)
 */
import type { ReactNode } from "react";
import { HudFrame } from "@/shared/ui";

// 표의 줄 바탕. Chakra의 표는 줄마다 바탕을 따로 칠하므로 판의 색으로 맞춘다.
export const OPAQUE = {
  "& tr": { bg: "bg.panel" },
  "& tbody tr:hover": { bg: "bg.muted" },
  "& th": { color: "fg.muted", fontWeight: "500", whiteSpace: "nowrap" },
  "& td": { fontVariantNumeric: "tabular-nums" },
} as const;

// 표 안의 링크
export const LINK = { textDecoration: "underline", textUnderlineOffset: "3px" } as const;

export function Panel({ children }: { children: ReactNode }) {
  return (
    <HudFrame bg="bg.panel" color="fg" px={{ base: "4", md: "6" }} py={{ base: "5", md: "6" }}>
      {children}
    </HudFrame>
  );
}
