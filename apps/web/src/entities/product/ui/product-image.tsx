import { Box } from "@chakra-ui/react";
import Image from "next/image";
import { ViewTransition } from "react";
import { productImagePath, productImageTransitionName } from "../model/product";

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
    // 목록의 상품 카드(ProductCard)와 같은 이름이라, 카드를 눌러 들어오면 그림이 카드 자리에서 커지며 이어진다.
    <ViewTransition name={productImageTransitionName(slug)} share="product-image" default="none">
      <Box position="relative" aspectRatio="1" overflow="hidden" rounded="xl" bg="#e4e0d9">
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
