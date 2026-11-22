"use client";

import { Box, Heading, SimpleGrid, Table, Text } from "@chakra-ui/react";
import { useLocale, useTranslations } from "next-intl";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatKrw, parseCategory } from "@/entities/product";

export interface AdminChartData {
  daily: Array<{ date: string; amount: number }>;
  byCategory: Array<{ category: string; amount: number }>;
}

const COLORS = ["#e0692a", "#6f86c9", "#c9a25a", "#86c9a8", "#c97a86", "#9aa3b5"];

/** 대시보드 차트. 차트마다 같은 숫자를 담은 표를 함께 둔다(화면 낭독기·키보드용). */
export function AdminCharts({ data }: { data: AdminChartData }) {
  const t = useTranslations("admin");
  const tc = useTranslations("categories");
  const locale = useLocale();
  const money = (value: number) => formatKrw(value, locale);
  const short = (value: number) => `${Math.round(value / 10000)}${locale === "ko" ? "만" : "0k"}`;
  const categoryRows = data.byCategory.map((row) => {
    const category = parseCategory(row.category);
    return { ...row, label: category ? tc(`${category}.name`) : row.category };
  });

  return (
    <SimpleGrid columns={{ base: 1, xl: 2 }} gap="6">
      <Box as="figure" borderWidth="1px" borderColor="border" rounded="xl" p="5" bg="bg.panel">
        <Heading as="h2" size="md" mb="4">
          {t("revenueChart")}
        </Heading>
        <Box h="64" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.daily} margin={{ left: 8, right: 8 }} accessibilityLayer={false}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.15} />
              <XAxis
                dataKey="date"
                tickFormatter={(value: string) => value.slice(5)}
                tick={{ fill: "currentColor", fontSize: 12 }}
              />
              <YAxis
                tickFormatter={short}
                tick={{ fill: "currentColor", fontSize: 12 }}
                width={48}
              />
              <Tooltip
                formatter={(value) => money(Number(value))}
                contentStyle={{
                  background: "#15151c",
                  border: "1px solid #3a3a46",
                  color: "#f2ece2",
                }}
              />
              <Line
                type="monotoneX"
                dataKey="amount"
                stroke="#e0692a"
                strokeWidth={2.5}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </Box>
        <details>
          <Text as="summary" cursor="pointer" mt="3" fontSize="sm">
            {t("chartTable")}
          </Text>
          <Table.Root size="sm" mt="2">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>{t("date")}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{t("amount")}</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {data.daily.map((row) => (
                <Table.Row key={row.date}>
                  <Table.Cell>{row.date}</Table.Cell>
                  <Table.Cell textAlign="end">{money(row.amount)}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </details>
      </Box>

      <Box as="figure" borderWidth="1px" borderColor="border" rounded="xl" p="5" bg="bg.panel">
        <Heading as="h2" size="md" mb="4">
          {t("categoryChart")}
        </Heading>
        <Box h="64" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={categoryRows}
              layout="vertical"
              margin={{ left: 16, right: 16 }}
              accessibilityLayer={false}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.15} />
              <XAxis
                type="number"
                tickFormatter={short}
                tick={{ fill: "currentColor", fontSize: 12 }}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={72}
                tick={{ fill: "currentColor", fontSize: 12 }}
              />
              <Tooltip
                formatter={(value) => money(Number(value))}
                contentStyle={{
                  background: "#15151c",
                  border: "1px solid #3a3a46",
                  color: "#f2ece2",
                }}
              />
              <Bar dataKey="amount" radius={[0, 6, 6, 0]}>
                {categoryRows.map((row, index) => (
                  <Cell key={row.category} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Box>
        <details>
          <Text as="summary" cursor="pointer" mt="3" fontSize="sm">
            {t("chartTable")}
          </Text>
          <Table.Root size="sm" mt="2">
            <Table.Body>
              {categoryRows.map((row) => (
                <Table.Row key={row.category}>
                  <Table.Cell>{row.label}</Table.Cell>
                  <Table.Cell textAlign="end">{money(row.amount)}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </details>
      </Box>
    </SimpleGrid>
  );
}
