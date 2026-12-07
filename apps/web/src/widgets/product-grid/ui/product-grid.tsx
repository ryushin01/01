/**
 * 상품 카드 격자. 카테고리 목록·검색 결과·찜 목록이 함께 쓴다. 카드마다 찜 버튼을 그림 위에 겹쳐 둔다.
 */
import { Box } from "@chakra-ui/react";
import { useLocale } from "next-intl";
import { type Product, ProductCard, pick } from "@/entities/product";
import { WishButton } from "@/features/wishlist";

/**
 * `priorityCount`: 화면에 바로 보이는 앞쪽 카드 수. 그 그림들은 먼저 받는다(priority).
 */
export function ProductGrid({
  products,
  priorityCount = 0,
}: {
  products: readonly Product[];
  priorityCount?: number;
}) {
  const locale = useLocale();
  return (
    // 좁은 화면 2열 → 3열 → 넓은 화면 4열. SimpleGrid 대신 Box의 grid 속성을 쓴다:
    // 이 격자는 클라이언트 화면(검색·찜)에도 실리는데, SimpleGrid를 쓰면 그 컴포넌트 코드가 화면마다 따로 딸려 간다.
    <Box
      as="ul"
      listStyleType="none"
      display="grid"
      gridTemplateColumns={{ base: "repeat(2, 1fr)", md: "repeat(3, 1fr)", lg: "repeat(4, 1fr)" }}
      gap="4"
    >
      {products.map((product, index) => (
        <li key={product.slug}>
          <ProductCard
            product={product}
            priority={index < priorityCount}
            action={<WishButton slug={product.slug} name={pick(product.name, locale)} />}
          />
        </li>
      ))}
    </Box>
  );
}
