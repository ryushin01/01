/**
 * 상품 엔티티의 공개 API. 상품 데이터와 규칙은 @01/catalog 패키지에 있고, 여기서는 웹 화면에 필요한 것(정렬, 카드, 가격표)을 더한다.
 */
export { ProductEditsProvider, useCatalog, useEditedProduct } from "./model/edits";
export { pick } from "./model/localize";
export {
  CATEGORIES,
  type Category,
  categorySummary,
  categoryTitleTransitionName,
  dealTitleTransitionName,
  findProduct,
  formatKrw,
  PRODUCTS,
  type Product,
  type ProductSort,
  parseCategory,
  parseSort,
  productImagePath,
  productsIn,
  salePrice,
  sortProducts,
  stockOf,
} from "./model/product";
export { PriceTag } from "./ui/price-tag";
export { ProductCard } from "./ui/product-card";
export { ProductImage } from "./ui/product-image";
export { ProductName, ProductPrice } from "./ui/product-text";
