import type { Metadata, Viewport } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { elice, mavenPro, UiProvider } from "@/shared/ui";

export async function generateRootMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  return {
    title: { default: t("brandLong"), template: `%s · ${t("brand")}` },
    description: t("tagline"),
    applicationName: t("brandLong"),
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
      className={`${mavenPro.variable} ${elice.variable}`}
    >
      <body>
        <NextIntlClientProvider>
          <UiProvider>{children}</UiProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
