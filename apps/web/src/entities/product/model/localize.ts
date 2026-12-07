/**
 * 한국어·영어 글 한 쌍에서 지금 언어의 글을 고른다. 예: pick(product.name, "en")
 * 인자 이름이 locale이지만 타입은 string이다: "en"만 영어로 보고 나머지는 한국어로 본다.
 */
import type { Localized } from "@01/catalog";

export function pick(value: Localized, locale: string): string {
  return locale === "en" ? value.en : value.ko;
}
