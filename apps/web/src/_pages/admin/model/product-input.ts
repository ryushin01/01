/**
 * 상품 이름·정가 고치기 입력 확인. 화면과 서버 액션이 같은 규칙을 쓴다(화면의 제한은 믿지 않고 서버에서 다시 확인).
 */
export const MAX_NAME = 60;
export const MAX_PRICE = 10_000_000;

export type ProductField = "name" | "price";

export type ProductInput =
  | { ok: true; slug: string; name: string; price: number }
  | { ok: false; errors: readonly ProductField[] };

export function parseProductInput(slug: unknown, name: unknown, price: unknown): ProductInput {
  const errors: ProductField[] = [];
  const title = typeof name === "string" ? name.trim() : "";
  if (title === "" || title.length > MAX_NAME) errors.push("name");
  // 입력칸 값은 글자로 온다. 숫자만으로 된 글자여야 하고("1e3"·"-5"·"12원"은 거절), 정수 1~천만 원이어야 한다.
  const won =
    typeof price === "string" && /^\d{1,9}$/.test(price.trim()) ? Number(price.trim()) : price;
  const validPrice =
    typeof won === "number" && Number.isInteger(won) && won >= 1 && won <= MAX_PRICE;
  if (!validPrice) errors.push("price");
  if (typeof slug !== "string" || !/^[a-z0-9-]{1,80}$/.test(slug)) return { ok: false, errors };
  if (errors.length > 0 || !validPrice) return { ok: false, errors };
  return { ok: true, slug, name: title, price: won };
}
