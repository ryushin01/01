import { Heading, Stack } from "@chakra-ui/react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { currentUser } from "@/shared/auth/index.server";
import { isDemo } from "@/shared/config";
import { CheckoutForm } from "./checkout-form";
import { DemoCheckout } from "./demo-checkout";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("checkout");
  return { title: t("title") };
}

export async function CheckoutPage() {
  const user = isDemo ? null : await currentUser();
  if (!isDemo && !user) redirect("/login?next=/checkout");
  const t = await getTranslations("checkout");
  return (
    <Stack maxW="3xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      <Heading as="h1" size="3xl" fontWeight="600">
        {t("title")}
      </Heading>
      {user ? <CheckoutForm defaultName={user.name} /> : <DemoCheckout />}
    </Stack>
  );
}
