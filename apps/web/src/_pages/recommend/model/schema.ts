/**
 * 스타일 추천 설문의 검사 규칙
 */
import { CATEGORIES, OCCASIONS, STYLES } from "@01/catalog";
import * as z from "zod/mini";

// 예산 선택지(원)
export const BUDGETS = [100000, 200000, 300000, 600000, 1500000] as const;

export const quizSchema = z.object({
  // 자리는 하나를 꼭 골라야 한다(안 고르면 오류 키 "occasion").
  occasion: z.enum(OCCASIONS, { message: "occasion" }),
  // 스타일은 하나 이상
  styles: z.array(z.enum(STYLES)).check(z.minLength(1, "styles")),
  // 라디오 버튼의 값은 글자("300000")라 숫자로 바꿔 받는다(coerce).
  budget: z.coerce.number().check(z.int(), z.positive()),
  // 카테고리는 고르지 않아도 된다(빈 배열 = 전체).
  categories: z.array(z.enum(CATEGORIES)),
});
// 검사 뒤의 타입(budget이 number)과 검사 전 입력의 타입(budget이 unknown). 폼은 입력 타입을, 제출 함수는 결과 타입을 쓴다.
export type QuizValues = z.infer<typeof quizSchema>;
export type QuizInput = z.input<typeof quizSchema>;
