/**
 * 검색 엔진·브라우저가 읽는 파일 셋(sitemap.xml, robots.txt, manifest)의 내용을 만든다.
 * 실제 규칙은 shared/seo에 있고, 여기서는 상품·카테고리 목록과 사이트 주소를 넘겨 주기만 한다
 * (shared 층은 entities 층을 가져올 수 없어, 둘을 잇는 일은 위 층인 _app이 맡는다).
 */
import type { MetadataRoute } from "next";
import { CATEGORIES, PRODUCTS } from "@/entities/product";
import { siteUrl } from "@/shared/config/index.server";
import { buildManifest, buildRobots, buildSitemap } from "@/shared/seo";

// 고정 화면 + 카테고리 6개 + 상품 48개의 주소 목록
export function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap({
    baseUrl: siteUrl(),
    productSlugs: PRODUCTS.map((product) => product.slug),
    categories: CATEGORIES,
    lastModified: new Date(),
  });
}

// 관리·장바구니·결제 같은 개인 화면은 검색에서 뺀다.
export function robots(): MetadataRoute.Robots {
  return buildRobots(siteUrl());
}

// 홈 화면에 추가했을 때의 앱 이름·색·아이콘
export function manifest(): MetadataRoute.Manifest {
  return buildManifest({
    description: "선글라스·슈트·넥타이·팔찌·반지·목걸이를 파는 가상 패션 쇼핑몰",
    themeColor: "#050508",
  });
}
