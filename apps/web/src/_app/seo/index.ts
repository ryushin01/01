import type { MetadataRoute } from "next";
import { CATEGORIES, PRODUCTS } from "@/entities/product";
import { siteUrl } from "@/shared/config/index.server";
import { buildManifest, buildRobots, buildSitemap } from "@/shared/seo";

export function sitemap(): MetadataRoute.Sitemap {
  return buildSitemap({
    baseUrl: siteUrl(),
    productSlugs: PRODUCTS.map((product) => product.slug),
    categories: CATEGORIES,
    lastModified: new Date(),
  });
}

export function robots(): MetadataRoute.Robots {
  return buildRobots(siteUrl());
}

export function manifest(): MetadataRoute.Manifest {
  return buildManifest({
    description: "선글라스·슈트·넥타이·팔찌·반지·목걸이를 파는 가상 패션 쇼핑몰",
    themeColor: "#050508",
  });
}
