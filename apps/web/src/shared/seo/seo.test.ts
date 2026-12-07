/**
 * 검색 엔진용 파일 테스트: sitemap·robots·manifest의 내용과 JSON-LD의 모양.
 */
import { expect, test } from "bun:test";
import { PRODUCTS } from "@01/catalog";
import { productJsonLd, serializeJsonLd, websiteJsonLd } from "./json-ld";
import { buildManifest, buildRobots, buildSitemap, PRIVATE_PATHS } from "./routes";

const base = "https://01-shop-ryushin01.pages.dev";
const categories = ["sunglasses", "suits"];

test("sitemap은 공개 화면과 상품 상세 전부를 담고 비공개 경로는 뺀다", () => {
  const entries = buildSitemap({
    baseUrl: `${base}/`,
    productSlugs: PRODUCTS.map((product) => product.slug),
    categories,
    lastModified: new Date("2026-11-23"),
  });
  const urls = entries.map((entry) => entry.url);
  for (const path of ["/", "/shop", "/event", "/consult", "/recommend"]) {
    expect(urls).toContain(path === "/" ? `${base}/` : `${base}${path}`);
  }
  for (const product of PRODUCTS) expect(urls).toContain(`${base}/shop/products/${product.slug}`);
  for (const path of PRIVATE_PATHS) {
    expect(urls.some((url) => url.startsWith(`${base}${path}`))).toBe(false);
  }
  expect(new Set(urls).size).toBe(urls.length);
});

test("robots는 공개를 허용하고 비공개를 막고 sitemap 주소를 알린다", () => {
  const robots = buildRobots(base);
  const rule = robots.rules[0];
  expect(rule?.allow).toBe("/");
  const disallow: readonly string[] = rule?.disallow ?? [];
  for (const path of ["/admin", "/login", "/checkout", "/cart", "/orders"]) {
    expect(disallow).toContain(path);
  }
  expect(robots.sitemap).toBe(`${base}/sitemap.xml`);
});

test("manifest는 이름과 로고 파생 아이콘을 가진다", () => {
  const manifest = buildManifest({ description: "설명", themeColor: "#050508" });
  expect(manifest.short_name).toBe("01");
  expect(manifest.icons.map((icon) => icon.src)).toContain("/brand/logo-512.png");
});

test("홈 JSON-LD는 WebSite와 Organization이다", () => {
  const types = websiteJsonLd({ baseUrl: base, name: "01 제로원", description: "설명" }).map(
    (item) => item["@type"],
  );
  expect(types).toEqual(["WebSite", "Organization"]);
});

test("상품 JSON-LD는 KRW 가격의 Product와 BreadcrumbList이며 파싱된다", () => {
  const [product, breadcrumb] = productJsonLd({
    baseUrl: base,
    slug: "demo",
    name: "데모 </script> 상품",
    description: "설명",
    imagePath: "/products/demo.webp",
    price: 12300,
    categoryName: "선글라스",
    categorySlug: "sunglasses",
    homeName: "홈",
    shopName: "쇼핑몰",
  });
  expect(product).toMatchObject({
    "@type": "Product",
    offers: { price: 12300, priceCurrency: "KRW" },
  });
  expect(breadcrumb?.["@type"]).toBe("BreadcrumbList");
  const serialized = serializeJsonLd(product ?? {});
  expect(serialized).not.toContain("<");
  expect(JSON.parse(serialized).name).toBe("데모 </script> 상품");
});
