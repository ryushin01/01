import type { Locale, Messages } from "@/shared/i18n";

// next-intl의 useTranslations·getTranslations가 메시지 키와 언어를 타입으로 검사하게 한다.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: Messages;
  }
}
