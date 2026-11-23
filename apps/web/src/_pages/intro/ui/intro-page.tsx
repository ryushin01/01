import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { CATEGORIES, PRODUCTS } from "@/entities/product";
import { siteUrl } from "@/shared/config/index.server";
import { JsonLdScript, pageMetadata, websiteJsonLd } from "@/shared/seo";
import { ThemeScope } from "@/shared/ui";
import { IntroGlobe } from "./intro-globe";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("intro");
  const tc = await getTranslations("common");
  return pageMetadata({
    title: t("title"),
    description: t("subtitle"),
    path: "/",
    siteName: tc("brandLong"),
    locale: await getLocale(),
  });
}

export async function IntroPage() {
  const t = await getTranslations("common");
  return (
    <ThemeScope>
      <JsonLdScript
        data={websiteJsonLd({
          baseUrl: siteUrl(),
          name: t("brandLong"),
          description: t("tagline"),
        })}
      />
      <main id="main">
        <IntroGlobe
          stats={{
            products: PRODUCTS.length,
            categories: CATEGORIES.length,
            deals: PRODUCTS.filter((product) => product.discountRate > 0).length,
          }}
          products={PRODUCTS.map(({ slug, category, name }) => ({
            slug,
            category,
            name: { ko: name.ko, en: name.en },
          }))}
        />
      </main>
    </ThemeScope>
  );
}
