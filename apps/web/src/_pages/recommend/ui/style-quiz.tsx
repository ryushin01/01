"use client";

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
import { formatKrw, ProductCard } from "@/entities/product";
import { BUDGETS, type QuizInput, type QuizValues, quizSchema } from "../model/schema";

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
  const [result, setResult] = useState<ReturnType<typeof recommend> | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<QuizInput, unknown, QuizValues>({
    resolver: zodResolver(quizSchema),
    defaultValues: { styles: [], categories: [], budget: 300000 },
  });

  const onSubmit = handleSubmit((values) => {
    setResult(
      recommend({
        occasion: values.occasion,
        styles: values.styles,
        budget: values.budget,
        categories: values.categories,
        limit: 8,
      }),
    );
  });

  return (
    <Stack gap="10">
      <chakra.form onSubmit={onSubmit} noValidate display="grid" gap="6">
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
          {errors.occasion ? (
            <Text id="occasion-error" color="danger" fontSize="sm" mt="1">
              {t("errors.occasion")}
            </Text>
          ) : null}
        </Fieldset.Root>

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
