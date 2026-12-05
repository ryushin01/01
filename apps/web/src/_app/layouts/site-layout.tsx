import { Box } from "@chakra-ui/react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { currentUser } from "@/shared/auth/index.server";
import { isDemo } from "@/shared/config";
import { SkipLink, ThemeScope } from "@/shared/ui";
import { DemoBanner } from "@/widgets/demo-banner";
import { SiteFooter } from "@/widgets/site-footer";
import { SiteHeader } from "@/widgets/site-header";

/** 쇼핑몰 공통 틀: 바로가기 · 데모 안내 · 머리글 · 본문 · 바닥글 */
export async function SiteLayout({ children }: { children: ReactNode }) {
  const t = await getTranslations("common");
  // 정적 데모는 요청마다 읽을 서버 세션이 없어, 머리글이 브라우저 데모 세션을 직접 읽는다.
  const user = isDemo ? null : await currentUser();
  return (
    <ThemeScope>
      <SkipLink label={t("skipToContent")} />
      {isDemo ? <DemoBanner /> : null}
      <SiteHeader user={user} />
      <Box as="main" id="main" tabIndex={-1} minH="60vh">
        {children}
      </Box>
      <SiteFooter />
    </ThemeScope>
  );
}
