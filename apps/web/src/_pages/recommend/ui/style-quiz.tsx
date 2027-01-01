"use client";

/**
 * 스타일 추천 설문: 자리(하나) · 스타일(여럿) · 예산(하나) · 카테고리(여럿, 선택)를 고르면 맞는 상품을 추천한다.
 * 추천은 @01/catalog의 순수 함수라 서버에 묻지 않고 브라우저에서 바로 계산한다(오프라인에서도 된다).
 */
import { CATEGORIES, OCCASIONS, recommend, STYLES } from "@01/catalog";
import {
  Box,
  Button,
  chakra,
  Fieldset,
  Heading,
  HStack,
  SimpleGrid,
  Stack,
  Text,
  Wrap,
} from "@chakra-ui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { formatKrw, ProductCard, useCatalog } from "@/entities/product";
import { BUDGETS, type QuizInput, type QuizValues, quizSchema } from "../model/schema";

// 선택지 하나(라디오·체크박스를 감싼 label)의 공통 스타일. 최소 높이 44px(minH 11)로 누르기 쉽게 한다.
const optionStyle = {
  display: "flex",
  alignItems: "center",
  gap: "2",
  minH: "11",
  px: "3",
  borderWidth: "1px",
  borderColor: "border",
  rounded: "md",
  cursor: "pointer",
  _hover: { borderColor: "accent.solid" },
} as const;

export function StyleQuiz() {
  const t = useTranslations("recommend");
  const tc = useTranslations();
  const locale = useLocale();
  const catalog = useCatalog();
  // 추천 결과. 아직 제출 전이면 null
  const [result, setResult] = useState<ReturnType<typeof recommend> | null>(null);
  // useForm의 타입 인자 셋: 입력 타입, 컨텍스트(안 씀), 검사를 통과한 뒤의 타입
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<QuizInput, unknown, QuizValues>({
    resolver: zodResolver(quizSchema),
    // 라디오의 값은 글자라 기본 예산도 글자로 준다(숫자로 주면 값은 쓰이지만 어느 라디오도 골라져 보이지 않는다).
    defaultValues: { styles: [], categories: [], budget: "300000" },
  });

  // 검사를 통과하면 추천을 계산해 결과에 넣는다.
  const onSubmit = handleSubmit((values) => {
    setResult(
      recommend(
        {
          occasion: values.occasion,
          styles: values.styles,
          budget: values.budget,
          categories: values.categories,
          limit: 8,
        },
        catalog,
      ),
    );
  });

  return (
    <Stack gap="10">
      <chakra.form onSubmit={onSubmit} noValidate display="grid" gap="6">
        {/* 자리: 라디오 묶음. fieldset/legend로 묶음의 이름("어떤 자리에 입으시나요?")을 준다. */}
        <Fieldset.Root invalid={Boolean(errors.occasion)}>
          <Fieldset.Legend fontWeight="700" mb="2">
            {t("occasion")}
          </Fieldset.Legend>
          <Wrap gap="2" aria-describedby={errors.occasion ? "occasion-error" : undefined}>
            {OCCASIONS.map((value) => (
              <chakra.label key={value} {...optionStyle}>
                <chakra.input
                  type="radio"
                  value={value}
                  {...register("occasion")}
                  w="4"
                  h="4"
                  accentColor="var(--chakra-colors-accent-solid)"
                />
                {tc(`occasions.${value}`)}
              </chakra.label>
            ))}
          </Wrap>
          {/* 고르지 않고 제출하면 묶음 아래에 오류 문구가 뜨고, aria-describedby로 묶음과 이어진다. */}
          {errors.occasion ? (
            <Text id="occasion-error" color="danger" fontSize="sm" mt="1">
              {t("errors.occasion")}
            </Text>
          ) : null}
        </Fieldset.Root>

        {/* 스타일: 체크박스 묶음(여럿 고를 수 있다) */}
        <Fieldset.Root invalid={Boolean(errors.styles)}>
          <Fieldset.Legend fontWeight="700" mb="2">
            {t("styles")}
          </Fieldset.Legend>
          <Wrap gap="2">
            {STYLES.map((value) => (
              <chakra.label key={value} {...optionStyle}>
                <chakra.input
                  type="checkbox"
                  value={value}
                  {...register("styles")}
                  w="4"
                  h="4"
                  accentColor="var(--chakra-colors-accent-solid)"
                  aria-describedby={errors.styles ? "styles-error" : undefined}
                />
                {tc(`styles.${value}`)}
              </chakra.label>
            ))}
          </Wrap>
          {errors.styles ? (
            <Text id="styles-error" color="danger" fontSize="sm" mt="1">
              {t("errors.styles")}
            </Text>
          ) : null}
        </Fieldset.Root>

        {/* 예산: 라디오 묶음 */}
        <Fieldset.Root>
          <Fieldset.Legend fontWeight="700" mb="2">
            {t("budget")}
          </Fieldset.Legend>
          <Wrap gap="2">
            {BUDGETS.map((value) => (
              <chakra.label key={value} {...optionStyle}>
                <chakra.input
                  type="radio"
                  value={value}
                  {...register("budget")}
                  w="4"
                  h="4"
                  accentColor="var(--chakra-colors-accent-solid)"
                />
                {t("budgetValue", { amount: formatKrw(value, locale) })}
              </chakra.label>
            ))}
          </Wrap>
        </Fieldset.Root>

        {/* 카테고리: 체크박스 묶음(고르지 않으면 전체에서 추천) */}
        <Fieldset.Root>
          <Fieldset.Legend fontWeight="700" mb="2">
            {t("categories")}
          </Fieldset.Legend>
          <Wrap gap="2">
            {CATEGORIES.map((value) => (
              <chakra.label key={value} {...optionStyle}>
                <chakra.input
                  type="checkbox"
                  value={value}
                  {...register("categories")}
                  w="4"
                  h="4"
                  accentColor="var(--chakra-colors-accent-solid)"
                />
                {tc(`categories.${value}.name`)}
              </chakra.label>
            ))}
          </Wrap>
        </Fieldset.Root>

        <HStack>
          <Button type="submit" size="lg" rounded="full" bg="accent.solid" color="accent.contrast">
            {t("submit")}
          </Button>
        </HStack>
      </chakra.form>

      {/* 결과. role="status" 상자를 미리 그려 두어, 결과가 생기면 "추천 상품 8개"를 스크린 리더가 읽는다. */}
      <Box role="status" aria-live="polite">
        {result ? (
          <Stack gap="4">
            <Heading as="h2" size="lg">
              {result.length ? t("results", { count: result.length }) : t("none")}
            </Heading>
            <SimpleGrid as="ul" listStyleType="none" columns={{ base: 2, md: 4 }} gap="4">
              {result.map(({ product, reasons }) => (
                <li key={product.slug}>
                  <ProductCard product={product} />
                  <Text fontSize="xs" color="fg.muted" mt="1">
                    {reasons.map((reason) => tc(`product.reasons.${reason}`)).join(" · ")}
                  </Text>
                </li>
              ))}
            </SimpleGrid>
          </Stack>
        ) : null}
      </Box>
    </Stack>
  );
}
