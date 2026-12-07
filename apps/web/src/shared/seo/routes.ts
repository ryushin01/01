/**
 * sitemap.xml·robots.txt·manifest의 내용을 만드는 순수 함수. 상품 목록은 인자로 받는다(shared 층은 entities를 모른다).
 */
// 검색에 노출하는 고정 공개 화면
export const PUBLIC_PATHS = ["/", "/shop", "/event", "/consult", "/recommend"] as const;

// 검색에 노출하지 않는 화면(robots에서 막고 sitemap에서 뺀다): 개인 정보가 있거나 로그인 뒤의 화면
export const PRIVATE_PATHS = [
  "/admin",
  "/api",
  "/cart",
  "/checkout",
  "/login",
  "/orders",
  "/signup",
] as const;

/**
 * sitemap 한 줄: 주소, 마지막 수정일, 얼마나 자주 바뀌는지, 상대적 중요도(0~1)
 */
export interface SitemapEntry {
  url: string;
  lastModified: Date;
  changeFrequency: "daily" | "weekly" | "monthly";
  priority: number;
}

/**
 * 기준 주소 + 경로. 기준 주소 끝의 "/"를 떼어 "//"가 생기지 않게 한다.
 */
function join(base: string, path: string): string {
  const root = base.replace(/\/$/, "");
  return path === "/" ? `${root}/` : `${root}${path}`;
}

/**
 * sitemap.xml 항목: 고정 공개 화면 + 카테고리 + 상품 상세 전부
 */
export function buildSitemap(input: {
  baseUrl: string;
  productSlugs: readonly string[];
  categories: readonly string[];
  lastModified: Date;
}): SitemapEntry[] {
  const { baseUrl, lastModified } = input;
  // 한 줄을 만드는 작은 함수(같은 baseUrl·lastModified를 줄마다 적지 않으려고)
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

/**
 * robots.txt: 모든 로봇에게 공개 화면은 허용, 비공개 화면은 차단, sitemap 주소를 알려 준다.
 */
export function buildRobots(baseUrl: string) {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: [...PRIVATE_PATHS] }],
    sitemap: join(baseUrl, "/sitemap.xml"),
    host: baseUrl.replace(/\/$/, ""),
  };
}

/**
 * 웹 앱 매니페스트. 아이콘은 `brand` 스크립트가 로고에서 만든 파일이다.
 */
export function buildManifest(input: { description: string; themeColor: string }) {
  return {
    name: "01 제로원",
    short_name: "01",
    description: input.description,
    start_url: "/",
    // standalone: 홈 화면에서 열면 주소창 없이 앱처럼 보인다.
    display: "standalone" as const,
    background_color: input.themeColor,
    theme_color: input.themeColor,
    icons: [
      { src: "/brand/logo-512.png", sizes: "512x512", type: "image/png", purpose: "any" as const },
      { src: "/brand/logo.svg", sizes: "any", type: "image/svg+xml", purpose: "any" as const },
    ],
  };
}
