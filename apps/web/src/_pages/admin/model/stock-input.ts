/**
 * 재고 고치기 입력 확인. 서버 액션은 누구나 부를 수 있으므로 화면의 입력칸 제한을 믿지 않고 다시 확인한다.
 */
export const MAX_STOCK = 9999;

export function parseStockInput(
  slug: unknown,
  stock: unknown,
): { slug: string; stock: number } | null {
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  // 입력칸 값은 글자로 올 수 있어 숫자로 바꿔 본다. 정수이고 0~9999여야 한다.
  const value = typeof stock === "string" && stock.trim() !== "" ? Number(stock) : stock;
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > MAX_STOCK) {
    return null;
  }
  return { slug, stock: value };
}
