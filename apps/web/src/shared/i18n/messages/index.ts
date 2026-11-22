import type { Locale } from "../config";
import { en } from "./en";
import { ko, type Messages } from "./ko";

export type { Messages };

export const messages: Record<Locale, Messages> = { ko, en };
