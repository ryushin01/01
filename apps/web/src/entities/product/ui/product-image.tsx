import { Box } from "@chakra-ui/react";
import Image from "next/image";
import { productImagePath } from "../model/product";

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
  );
}
