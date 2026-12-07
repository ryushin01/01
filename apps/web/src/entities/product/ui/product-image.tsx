import { Box } from "@chakra-ui/react";
import Image from "next/image";
import { ViewTransition } from "react";
import { productImagePath, productImageTransitionName } from "../model/product";

/**
 * 상품 상세의 큰 그림. alt에는 "○○ 상품 사진" 같은 설명이 들어온다(여기서는 그림이 내용이라 대체 텍스트가 필요하다).
 */
export function ProductImage({
  slug,
  alt,
  priority = false,
}: {
  slug: string;
  alt: string;
  priority?: boolean;
}) {
  return (
    // 목록의 상품 카드(ProductCard)와 같은 전환 이름이라, 카드를 눌러 들어오면 그림이 카드 자리에서 커지며 이어진다.
    <ViewTransition name={productImageTransitionName(slug)} share="product-image" default="none">
      <Box position="relative" aspectRatio="1" overflow="hidden" rounded="xl" bg="#e4e0d9">
        {/* 상세로 바로 들어온 경우 가장 큰 그림이므로 priority로 먼저 받는다(LCP 개선). */}
        <Image
          src={productImagePath(slug)}
          alt={alt}
          fill
          sizes="(max-width: 768px) 100vw, 50vw"
          priority={priority}
          style={{ objectFit: "cover" }}
        />
      </Box>
    </ViewTransition>
  );
}
