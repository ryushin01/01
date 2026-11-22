import type { Localized } from "@01/catalog";

export function pick(value: Localized, locale: string): string {
  return locale === "en" ? value.en : value.ko;
}
