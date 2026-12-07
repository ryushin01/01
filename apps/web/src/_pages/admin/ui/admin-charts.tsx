"use client";

/**
 * 대시보드 차트(Recharts). 차트는 브라우저의 크기 측정과 SVG 그리기가 필요해 클라이언트 컴포넌트다.
 */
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

/**
 * 차트에 넘길 숫자: 날짜별 매출, 카테고리별 매출
 */
export interface AdminChartData {
  daily: Array<{ date: string; amount: number }>;
  byCategory: Array<{ category: string; amount: number }>;
}

// 막대 색(카테고리 순서대로 돌려 쓴다)
const COLORS = ["#e0692a", "#6f86c9", "#c9a25a", "#86c9a8", "#c97a86", "#9aa3b5"];

/**
 * 차트 둘(일별 매출 선 그래프, 카테고리별 매출 막대 그래프).
 * 차트는 눈으로만 읽을 수 있으므로 장식으로 숨기고(aria-hidden), 같은 숫자를 담은 표를 <details> 안에 함께 둔다.
 * 스크린 리더·키보드 사용자는 "표로 보기"를 펼쳐 같은 정보를 얻는다.
 */
export function AdminCharts({ data, days }: { data: AdminChartData; days: number }) {
  const t = useTranslations("admin");
  const tc = useTranslations("categories");
  const locale = useLocale();
  // 금액 전체 표기(₩1,234,000)와 축 눈금용 짧은 표기(123만 / 1230k)
  const money = (value: number) => formatKrw(value, locale);
  const short = (value: number) => `${Math.round(value / 10000)}${locale === "ko" ? "만" : "0k"}`;
  // 카테고리 값에 화면 언어의 이름을 붙인다. 모르는 값이면 값 그대로 보여 준다.
  const categoryRows = data.byCategory.map((row) => {
    const category = parseCategory(row.category);
    return { ...row, label: category ? tc(`${category}.name`) : row.category };
  });

  return (
    <SimpleGrid columns={{ base: 1, xl: 2 }} gap="6">
      {/* <figure>: 그림·차트와 그 설명을 한 덩어리로 묶는 HTML 요소 */}
      <Box as="figure" borderWidth="1px" borderColor="border" rounded="xl" p="5" bg="bg.panel">
        <Heading as="h2" size="md" mb="4">
          {t("revenueChart", { days })}
        </Heading>
        <Box h="64" aria-hidden="true">
          {/* ResponsiveContainer: 부모 상자 크기에 맞춰 차트 크기를 정한다. */}
          {/* accessibilityLayer={false}: Recharts가 넣는 키보드 탐색 층을 끈다(차트를 통째로 숨기고 표를 주므로). */}
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.daily} margin={{ left: 8, right: 8 }} accessibilityLayer={false}>
              {/* stroke="currentColor": 글자색을 따라가므로 어두운·밝은 화면 모두에서 보인다. */}
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" strokeOpacity={0.15} />
              <XAxis
                // 날짜 "2026-12-08"에서 앞의 연도를 떼고 "12-08"만 눈금에 쓴다.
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
        {/* <details>/<summary>: 자바스크립트 없이 펼치고 접는 HTML 요소. 키보드로도 열 수 있다. */}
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
          {t("categoryChart", { days })}
        </Heading>
        <Box h="64" aria-hidden="true">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={categoryRows}
              // layout="vertical": 막대를 가로로 눕힌다(카테고리 이름이 길어도 읽기 쉽다).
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
              {/* 막대 끝만 둥글게(오른쪽 위·아래 6px). 막대마다 색을 달리한다. */}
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
