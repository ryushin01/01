import { CATEGORIES, OCCASIONS, STYLES } from "@01/catalog";
import { z } from "zod";

export const BUDGETS = [100000, 200000, 300000, 600000, 1500000] as const;

export const quizSchema = z.object({
  occasion: z.enum(OCCASIONS, { message: "occasion" }),
  styles: z.array(z.enum(STYLES)).min(1, "styles"),
  budget: z.coerce.number().int().positive(),
  categories: z.array(z.enum(CATEGORIES)),
});
export type QuizValues = z.infer<typeof quizSchema>;
export type QuizInput = z.input<typeof quizSchema>;
