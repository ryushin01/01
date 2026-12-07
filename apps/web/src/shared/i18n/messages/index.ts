/**
 * 언어별 화면 문구 묶음. 한국어(ko.ts)의 모양이 기준이고 영어(en.ts)는 같은 모양이어야 한다(키가 빠지면 타입 오류).
 */
import type { Locale } from "../config";
import { en } from "./en";
import { ko, type Messages } from "./ko";

export type { Messages };

// `messages["ko"]`·`messages["en"]`으로 꺼낸다.
export const messages: Record<Locale, Messages> = { ko, en };
