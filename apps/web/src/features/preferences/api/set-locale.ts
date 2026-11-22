"use server";

import { cookies } from "next/headers";
import { LOCALE_COOKIE, toLocale } from "@/shared/i18n";

export async function setLocale(value: string): Promise<void> {
  (await cookies()).set(LOCALE_COOKIE, toLocale(value), {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
