/**
 * 쇼핑몰 공통 틀. `(site)` 묶음의 모든 화면(쇼핑몰·이벤트·상담·결제·관리…)을 감싼다.
 */
import { Box } from "@chakra-ui/react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { ProductEditsProvider } from "@/entities/product";
import { productEdits } from "@/entities/product/index.server";
import { currentUser } from "@/shared/auth/index.server";
import { isDemo } from "@/shared/config";
import { SkipLink, ThemeScope } from "@/shared/ui";
import { DemoBanner } from "@/widgets/demo-banner";
import { SiteFooter } from "@/widgets/site-footer";
import { SiteHeader } from "@/widgets/site-header";

/**
 * 순서: 본문 바로가기 · 데모 안내 띠 · 머리글 · 본문 · 바닥글
 */
export async function SiteLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("common");
  // 서버 모드는 여기서 세션(쿠키)을 읽어 머리글에 넘긴다.
  // 정적 데모는 요청마다 읽을 서버가 없으므로 null을 넘기고, 머리글이 브라우저 데모 세션을 직접 읽는다.
  // `isDemo`는 빌드 때 정해지는 상수라, 데모 빌드에서는 currentUser() 쪽 코드가 아예 실행되지 않는다.
  const user = isDemo ? null : await currentUser();
  // 관리자가 고친 상품 이름·정가도 같은 까닭으로 서버 모드에서만 여기서 읽어 모든 화면에 내려 준다.
  const edits = isDemo ? {} : await productEdits();
  return (
    // ThemeScope: 주소에 따라 색 테마(쇼핑몰·이벤트)를 정하는 범위
    <ThemeScope>
      {/* 키보드 사용자가 Tab 한 번으로 메뉴를 건너뛰고 본문으로 가는 링크 */}
      <SkipLink label={t("skipToContent")} />
      {isDemo ? <DemoBanner /> : null}
      <SiteHeader user={user} />
      {/* tabIndex={-1}: Tab 순서에는 넣지 않지만 "본문 바로가기"로 초점을 옮길 수 있게 한다. */}
      <Box as="main" id="main" tabIndex={-1} minH="60vh">
        <ProductEditsProvider edits={edits}>{children}</ProductEditsProvider>
      </Box>
      <SiteFooter />
    </ThemeScope>
  );
}
