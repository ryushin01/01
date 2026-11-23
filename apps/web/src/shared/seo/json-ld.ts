export type JsonLd = Record<string, unknown>;

/** `</script>`로 태그를 빠져나가지 못하게 `<`를 유니코드로 바꾼 JSON 문자열 */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function abs(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/$/, "")}${path}`;
}

export function websiteJsonLd(input: { baseUrl: string; name: string; description: string }) {
  const root = `${input.baseUrl.replace(/\/$/, "")}/`;
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${root}#website`,
      url: root,
      name: input.name,
      description: input.description,
      inLanguage: "ko-KR",
    },
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${root}#organization`,
      url: root,
      name: input.name,
      logo: abs(input.baseUrl, "/brand/logo-512.png"),
    },
  ] satisfies JsonLd[];
}

export function productJsonLd(input: {
  baseUrl: string;
  slug: string;
  name: string;
  description: string;
  imagePath: string;
  price: number;
  categoryName: string;
  categorySlug: string;
  homeName: string;
  shopName: string;
}) {
  const url = abs(input.baseUrl, `/shop/products/${input.slug}`);
  return [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: input.name,
      description: input.description,
      image: abs(input.baseUrl, input.imagePath),
      url,
      sku: input.slug,
      offers: {
        "@type": "Offer",
        price: input.price,
        priceCurrency: "KRW",
        availability: "https://schema.org/InStock",
        url,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: input.homeName, item: abs(input.baseUrl, "/") },
        {
          "@type": "ListItem",
          position: 2,
          name: input.shopName,
          item: abs(input.baseUrl, "/shop"),
        },
        {
          "@type": "ListItem",
          position: 3,
          name: input.categoryName,
          item: abs(input.baseUrl, `/shop/category/${input.categorySlug}`),
        },
        { "@type": "ListItem", position: 4, name: input.name, item: url },
      ],
    },
  ] satisfies JsonLd[];
}
