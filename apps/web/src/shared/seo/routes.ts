/** 검색에 노출하는 고정 공개 화면 */
export const PUBLIC_PATHS = ["/", "/shop", "/event", "/consult", "/recommend"] as const;

/** 검색에 노출하지 않는 화면(robots disallow, sitemap 제외) */
export const PRIVATE_PATHS = [
  "/admin",
  "/api",
  "/cart",
  "/checkout",
  "/login",
  "/orders",
  "/signup",
] as const;

export interface SitemapEntry {
  url: string;
  lastModified: Date;
  changeFrequency: "daily" | "weekly" | "monthly";
  priority: number;
}

function join(base: string, path: string): string {
  const root = base.replace(/\/$/, "");
  return path === "/" ? `${root}/` : `${root}${path}`;
}

/** sitemap.xml 항목: 고정 공개 화면 + 카테고리 + 상품 상세 전부 */
export function buildSitemap(input: {
  baseUrl: string;
  productSlugs: readonly string[];
  categories: readonly string[];
  lastModified: Date;
}): SitemapEntry[] {
  const { baseUrl, lastModified } = input;
  const entry = (
    path: string,
    changeFrequency: SitemapEntry["changeFrequency"],
    priority: number,
  ): SitemapEntry => ({ url: join(baseUrl, path), lastModified, changeFrequency, priority });
  return [
    entry("/", "weekly", 1),
    entry("/shop", "daily", 0.9),
    ...input.categories.map((category) => entry(`/shop/category/${category}`, "weekly", 0.7)),
    ...input.productSlugs.map((slug) => entry(`/shop/products/${slug}`, "weekly", 0.8)),
    entry("/event", "weekly", 0.6),
    entry("/consult", "monthly", 0.5),
    entry("/recommend", "monthly", 0.5),
  ];
}

/** robots.txt: 공개 화면 허용, 비공개 화면 차단, sitemap 주소 */
export function buildRobots(baseUrl: string) {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: [...PRIVATE_PATHS] }],
    sitemap: join(baseUrl, "/sitemap.xml"),
    host: baseUrl.replace(/\/$/, ""),
  };
}

/** 웹 앱 매니페스트. 아이콘은 `brand` 스크립트가 만든 로고 파생 파일 */
export function buildManifest(input: { description: string; themeColor: string }) {
  return {
    name: "01 제로원",
    short_name: "01",
    description: input.description,
    start_url: "/",
    display: "standalone" as const,
    background_color: input.themeColor,
    theme_color: input.themeColor,
    icons: [
      { src: "/brand/logo-512.png", sizes: "512x512", type: "image/png", purpose: "any" as const },
      { src: "/brand/logo.svg", sizes: "any", type: "image/svg+xml", purpose: "any" as const },
    ],
  };
}
