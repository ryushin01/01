"use client";

import { Box, Button, chakra, Field, Input, Stack } from "@chakra-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { authClient } from "@/shared/auth";
import { loginSchema, type SignupValues, safeNext, signupSchema } from "../model/schema";

type ErrorKey = "email" | "password" | "name";
function errorKey(value: string | undefined): ErrorKey | null {
  return value === "email" || value === "password" || value === "name" ? value : null;
}

/** 로그인·가입 폼(같은 칸을 쓰고 가입만 이름 칸이 더 있다) */
export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const schema = mode === "signup" ? signupSchema : loginSchema.extend({ name: z.string() });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", name: "" },
  });

  const message = (key: string | undefined) => {
    const known = errorKey(key);
    return known ? t(`errors.${known}`) : undefined;
  };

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
      router.push(safeNext(next));
      router.refresh();
    });
  });

  return (
    <chakra.form onSubmit={onSubmit} noValidate>
      <Stack gap="4">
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
          <Field.Root invalid={Boolean(errors.name)} required>
            <Field.Label>{t("name")}</Field.Label>
            <Input autoComplete="name" {...register("name")} />
            <Field.ErrorText>{message(errors.name?.message)}</Field.ErrorText>
          </Field.Root>
        ) : null}
        <Field.Root invalid={Boolean(errors.email)} required>
          <Field.Label>{t("email")}</Field.Label>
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
