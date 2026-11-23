import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { CATEGORIES, PRODUCTS } from "@/entities/product";
import { ThemeScope } from "@/shared/ui";
import { IntroGlobe } from "./intro-globe";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("intro");
  return { title: t("title") };
}

export function IntroPage() {
  return (
    <ThemeScope>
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
