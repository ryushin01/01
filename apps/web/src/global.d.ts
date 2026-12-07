/**
 * 전역 타입 선언 파일(.d.ts는 실행 코드 없이 타입만 담는다).
 */
import type { Locale, Messages } from "@/shared/i18n";

// `declare module`로 next-intl의 타입에 우리 프로젝트의 언어·메시지 모양을 끼워 넣는다(모듈 보강).
// 이렇게 하면 `t("없는.키")`처럼 메시지에 없는 키를 쓰는 순간 타입 오류가 난다.
declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: Messages;
  }
}
