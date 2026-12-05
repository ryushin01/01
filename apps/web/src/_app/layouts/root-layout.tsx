import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { siteUrl } from "@/shared/config/index.server";
import { elice, inter, mavenPro, oxanium, spaceGrotesk, UiProvider } from "@/shared/ui";

export async function generateRootMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  const locale = await getLocale();
  return {
    // OG·트위터 이미지 주소를 절대 주소로 만들 기준(공개 데모 배포는 BETTER_AUTH_URL = https://01-shop-ryushin01.pages.dev)
    metadataBase: new URL(siteUrl()),
    title: { default: t("brandLong"), template: `%s · ${t("brand")}` },
    description: t("tagline"),
    applicationName: t("brandLong"),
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

export const rootViewport: Viewport = {
  themeColor: "#050508",
  colorScheme: "dark light",
};

export async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      suppressHydrationWarning
      className={`${mavenPro.variable} ${elice.variable} ${oxanium.variable} ${spaceGrotesk.variable} ${inter.variable}`}
    >
      <body>
        <NextIntlClientProvider>
          <UiProvider>{children}</UiProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
