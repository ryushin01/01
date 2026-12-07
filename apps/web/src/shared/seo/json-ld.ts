/**
 * JSON-LD: 검색 엔진이 화면 내용을 정확히 알도록 <script type="application/ld+json">에 넣는 구조화 데이터.
 * schema.org가 정한 낱말(@type: Product, Offer…)을 쓰면 검색 결과에 가격·경로 같은 정보가 함께 보일 수 있다.
 */
// 모양이 다양해서 "글자 키에 아무 값"으로만 잡아 둔다.
export type JsonLd = Record<string, unknown>;

/**
 * JSON 글자로 바꾸되 `<`를 `<`로 바꾼다.
 * 값에 "</script>"가 들어 있으면 태그가 거기서 끝나 뒤의 글자가 HTML로 읽히기 때문이다(XSS 방지).
 */
export function serializeJsonLd(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/**
 * 사이트 주소 + 경로 = 절대 주소
 */
function abs(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/$/, "")}${path}`;
}

/**
 * 메인 화면용: 이 사이트(WebSite)와 운영 주체(Organization)
 */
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
    // `satisfies`는 "이 값이 JsonLd[] 모양에 맞는지 검사만 하고, 타입은 적은 그대로 둔다"는 뜻이다.
  ] satisfies JsonLd[];
}

/**
 * 상품 상세용: 상품(Product + 가격 Offer)과 경로(BreadcrumbList: 처음 › 쇼핑몰 › 카테고리 › 상품)
 */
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
