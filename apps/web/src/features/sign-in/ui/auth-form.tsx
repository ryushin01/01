"use client";

/**
 * 로그인·가입 폼. React Hook Form(입력 상태 관리)과 zod(검사 규칙)를 zodResolver로 잇는다.
 */
import { Box, Button, chakra, Field, Input, Stack } from "@chakra-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import * as z from "zod/mini";
import { authClient } from "@/shared/auth";
import { loginSchema, type SignupValues, safeNext, signupSchema } from "../model/schema";

// 스키마가 오류 메시지 자리에 적어 둔 키. 번역 파일에 있는 키만 통과시킨다.
type ErrorKey = "email" | "password" | "name";
function errorKey(value: string | undefined): ErrorKey | null {
  return value === "email" || value === "password" || value === "name" ? value : null;
}

/**
 * 로그인과 가입이 같은 폼을 쓰고, 가입만 이름 칸이 더 있다. next는 성공 뒤 갈 주소.
 */
export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const t = useTranslations("auth");
  const router = useRouter();
  // 서버(또는 데모 DB)가 돌려준 오류 문구. 칸별 검사 오류(errors)와는 따로 둔다.
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // 로그인에는 이름 칸이 없으므로, 폼 값의 모양(SignupValues)을 맞추려고 아무 글이나 받는 name을 붙인다.
  const schema = mode === "signup" ? signupSchema : z.extend(loginSchema, { name: z.string() });
  // register: 입력칸을 폼에 연결, handleSubmit: 검사를 통과했을 때만 내 함수를 부름, errors: 칸별 오류
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", name: "" },
  });

  /**
   * 오류 키를 지금 언어의 문구로 바꾼다.
   */
  const message = (key: string | undefined) => {
    const known = errorKey(key);
    return known ? t(`errors.${known}`) : undefined;
  };

  // 제출: 검사를 통과한 값으로 가입 또는 로그인한다. 결과를 기다리는 동안 pending이 true라 버튼이 "처리 중"이 된다.
  const onSubmit = handleSubmit((values) => {
    setServerError(null);
    startTransition(async () => {
      const result =
        mode === "signup"
          ? await authClient.signUp.email({
              email: values.email,
              password: values.password,
              name: values.name,
            })
          : await authClient.signIn.email({ email: values.email, password: values.password });
      if (result.error) {
        // Better Auth의 오류 코드에서 낱말만 보고 문구를 고른다(이미 가입됨 / 이메일·비밀번호 틀림 / 그 밖).
        const code = result.error.code ?? "";
        setServerError(
          code.includes("EXISTS")
            ? t("errors.exists")
            : code.includes("INVALID")
              ? t("errors.invalid")
              : t("errors.failed"),
        );
        return;
      }
      // 성공: 돌아갈 주소(바깥 주소는 safeNext가 막는다)로 가고, 서버 모드는 refresh로 머리글을 다시 받는다.
      router.push(safeNext(next));
      router.refresh();
    });
  });

  return (
    // noValidate: 브라우저 기본 검사 말풍선을 끄고 우리 검사·문구를 쓴다.
    <chakra.form onSubmit={onSubmit} noValidate>
      <Stack gap="4">
        {/* 서버 오류는 role="alert"라 나타나는 즉시 스크린 리더가 읽는다. */}
        {serverError ? (
          <Box
            role="alert"
            color="danger"
            borderWidth="1px"
            borderColor="danger"
            rounded="md"
            p="3"
          >
            {serverError}
          </Box>
        ) : null}
        {mode === "signup" ? (
          // Field.Root의 invalid가 입력칸에 aria-invalid를, ErrorText가 aria-describedby 연결을 넣어 준다.
          <Field.Root invalid={Boolean(errors.name)} required>
            <Field.Label>{t("name")}</Field.Label>
            <Input autoComplete="name" {...register("name")} />
            <Field.ErrorText>{message(errors.name?.message)}</Field.ErrorText>
          </Field.Root>
        ) : null}
        <Field.Root invalid={Boolean(errors.email)} required>
          <Field.Label>{t("email")}</Field.Label>
          {/* autoComplete: 브라우저·비밀번호 관리자가 알맞은 값을 채우도록 칸의 뜻을 알려 준다. */}
          <Input type="email" autoComplete="email" {...register("email")} />
          <Field.ErrorText>{message(errors.email?.message)}</Field.ErrorText>
        </Field.Root>
        <Field.Root invalid={Boolean(errors.password)} required>
          <Field.Label>{t("password")}</Field.Label>
          <Input
            type="password"
            autoComplete={mode === "signup" ? "new-password" : "current-password"}
            {...register("password")}
          />
          <Field.HelperText>{t("passwordHint")}</Field.HelperText>
          <Field.ErrorText>{message(errors.password?.message)}</Field.ErrorText>
        </Field.Root>
        <Button
          type="submit"
          size="lg"
          rounded="full"
          bg="accent.solid"
          color="accent.contrast"
          loading={pending}
        >
          {mode === "signup" ? t("submitSignup") : t("submitLogin")}
        </Button>
      </Stack>
    </chakra.form>
  );
}
