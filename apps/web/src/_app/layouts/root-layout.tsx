/**
 * 모든 화면의 뼈대: <html>·<body>, 글꼴, 다국어, UI 테마.
 * 이 파일의 함수는 `async`인 서버 컴포넌트다. 서버(또는 빌드)에서 한 번 실행돼 HTML을 만들고, 브라우저로는 코드가 가지 않는다.
 */
import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { siteUrl } from "@/shared/config/index.server";
import {
  albertSans,
  chakraPetch,
  cinzel,
  goormSans,
  gowunBatang,
  UiProvider,
  wantedSans,
} from "@/shared/ui";

/**
 * <head>에 들어갈 기본 정보(제목·설명·공유 카드). 화면마다 pageMetadata로 일부를 덮어쓴다.
 */
export async function generateRootMetadata(): Promise<Metadata> {
  // getTranslations: 서버 컴포넌트에서 번역 문구를 읽는 함수. "common"은 메시지 파일의 묶음 이름이다.
  const t = await getTranslations("common");
  const locale = await getLocale();
  return {
    // 공유 그림(OG·트위터) 주소를 절대 주소로 만들 기준. 공개 데모 배포는 BETTER_AUTH_URL = https://01-shop-ryushin01.pages.dev
    metadataBase: new URL(siteUrl()),
    // 화면이 제목을 주면 "화면 제목 · 01" 꼴(template), 안 주면 default
    title: { default: t("brandLong"), template: `%s · ${t("brand")}` },
    description: t("tagline"),
    applicationName: t("brandLong"),
    // Open Graph: 메신저·SNS에 링크를 붙였을 때 보이는 카드 정보
    openGraph: {
      type: "website",
      siteName: t("brandLong"),
      title: t("brandLong"),
      description: t("tagline"),
      locale: locale === "en" ? "en_US" : "ko_KR",
    },
    twitter: { card: "summary_large_image", title: t("brandLong"), description: t("tagline") },
  };
}

/**
 * 브라우저 주소창·상태 표시줄 색과, 어두운·밝은 화면을 모두 지원한다는 표시
 */
export const rootViewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: dark)", color: "#0e0d0c" }, { color: "#faf8f3" }],
  colorScheme: "light dark",
};

/**
 * 루트 레이아웃 컴포넌트. `children`에는 그 주소의 화면(page.tsx)이 들어온다.
 */
export async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    // lang: 스크린 리더가 어떤 언어로 읽을지 정한다.
    // suppressHydrationWarning: next-themes가 화면을 그리기 전에 <html>에 class를 붙여 서버 HTML과 달라지는 것을 허용한다.
    // className: next/font가 만든 CSS 변수(--font-chakra 등)를 문서 전체에서 쓸 수 있게 건다.
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${albertSans.variable} ${wantedSans.variable} ${chakraPetch.variable} ${goormSans.variable} ${cinzel.variable} ${gowunBatang.variable}`}
    >
      <body>
        {/* 클라이언트 컴포넌트에서도 useTranslations를 쓸 수 있게 문구를 내려 준다. */}
        <NextIntlClientProvider>
          {/* Chakra UI 테마 + 어두운·밝은 화면 전환 */}
          <UiProvider>{children}</UiProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
