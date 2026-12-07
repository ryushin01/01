/**
 * 결제 화면(`/checkout`). 로그인한 사용자만 주문서를 볼 수 있다.
 */
import { Heading, Stack } from "@chakra-ui/react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { pointsBalanceOf } from "@/entities/order/index.server";
import { currentUser } from "@/shared/auth/index.server";
import { isDemo } from "@/shared/config";
import { CheckoutForm } from "./checkout-form";
import { DemoCheckout } from "./demo-checkout";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("checkout");
  return { title: t("title") };
}

export async function CheckoutPage() {
  // 서버 모드: 서버가 세션을 읽어 로그인하지 않았으면 로그인 화면으로 보낸다(돌아올 주소 포함).
  // 정적 데모: 세션이 브라우저에만 있어 DemoCheckout(클라이언트 컴포넌트)이 같은 일을 한다.
  const user = isDemo ? null : await currentUser();
  if (!isDemo && !user) redirect("/login?next=/checkout");
  const t = await getTranslations("checkout");
  const balance = user ? await pointsBalanceOf(user.id) : 0;
  return (
    <Stack maxW="3xl" mx="auto" px={{ base: "4", md: "8" }} py="10" gap="6">
      <Heading as="h1" size="3xl" fontWeight="600">
        {t("title")}
      </Heading>
      {user ? <CheckoutForm defaultName={user.name} pointsBalance={balance} /> : <DemoCheckout />}
    </Stack>
  );
}
