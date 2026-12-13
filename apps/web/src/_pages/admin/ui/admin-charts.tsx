"use client";

/**
 * 대시보드 차트(직접 그린 SVG). 차트 라이브러리 없이 선 그래프·막대 그래프를 그린다(번들을 약 98 kB 줄임).
 * 글자가 늘어나거나 작아지지 않게 상자의 실제 너비를 재서 그 크기로 그리므로 클라이언트 컴포넌트다.
 */
import { Box, Heading, SimpleGrid, Table, Text } from "@chakra-ui/react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { formatKrw, parseCategory } from "@/entities/product";
import { labelIndexes, niceScale } from "../model/chart-scale";

/**
 * 차트에 넘길 숫자: 날짜별 매출, 카테고리별 매출
 */
export interface AdminChartData {
  daily: Array<{ date: string; amount: number }>;
  byCategory: Array<{ category: string; amount: number }>;
}

// 막대 색(카테고리 순서대로 돌려 쓴다)
const COLORS = ["#e0692a", "#6f86c9", "#c9a25a", "#86c9a8", "#c97a86", "#9aa3b5"];
// 차트 높이(px). 상자의 h="64"(16rem)와 같다.
const HEIGHT = 256;
// 눈금 글자 크기와 격자선 모양
const FONT = 12;
const GRID = { stroke: "currentColor", strokeOpacity: 0.15, strokeDasharray: "3 3" } as const;

/**
 * 상자의 너비를 잰다. ref 콜백 안에서 ResizeObserver를 만들고, 요소가 사라지면 정리 함수가 멈춘다.
 * 처음(서버 렌더·측정 전)에는 0이라 아무것도 그리지 않는다.
 */
function useWidth() {
  const [width, setWidth] = useState(0);
  const ref = (element: HTMLDivElement | null) => {
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.round(entry.contentRect.width));
    });
    observer.observe(element);
    return () => observer.disconnect();
  };
  return [ref, width] as const;
}

/**
 * 일별 매출 선 그래프. 점에 마우스를 올리면 <title>로 날짜와 금액이 보인다.
 */
function LineSvg({
  rows,
  width,
  money,
  short,
}: {
  rows: Array<{ date: string; amount: number }>;
  width: number;
  money: (value: number) => string;
  short: (value: number) => string;
}) {
  // 안쪽 여백: 왼쪽은 y축 글자, 아래는 x축 글자 자리
  // 오른쪽은 가운데 정렬한 마지막 날짜("12-14")의 절반 폭이 잘리지 않게 둔다.
  const pad = { left: 52, right: 24, top: 12, bottom: 28 };
  const plotW = Math.max(0, width - pad.left - pad.right);
  const plotH = HEIGHT - pad.top - pad.bottom;
  const { top, ticks } = niceScale(Math.max(0, ...rows.map((row) => row.amount)));
  // 날짜 번호 → x, 금액 → y(위가 큰 값)
  const x = (index: number) =>
    pad.left + (rows.length <= 1 ? plotW / 2 : (index * plotW) / (rows.length - 1));
  const y = (value: number) => pad.top + plotH * (1 - value / top);
  const path = rows
    .map((row, index) => `${index === 0 ? "M" : "L"}${x(index)},${y(row.amount)}`)
    .join(" ");
  return (
    <svg width={width} height={HEIGHT} fontSize={FONT} fill="currentColor" aria-hidden="true">
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={pad.left} x2={width - pad.right} y1={y(tick)} y2={y(tick)} {...GRID} />
          <text x={pad.left - 6} y={y(tick)} textAnchor="end" dominantBaseline="middle">
            {short(tick)}
          </text>
        </g>
      ))}
      {/* 날짜 "2026-12-08"에서 연도를 떼고 "12-08"만 쓴다. 날짜가 많으면 고르게 몇 개만 */}
      {labelIndexes(rows.length).map((index) => (
        <text key={index} x={x(index)} y={HEIGHT - 8} textAnchor="middle">
          {rows[index]?.date.slice(5)}
        </text>
      ))}
      <path d={path} fill="none" stroke="#e0692a" strokeWidth={2.5} strokeLinejoin="round" />
      {rows.map((row, index) => (
        <circle key={row.date} cx={x(index)} cy={y(row.amount)} r={3} fill="#e0692a">
          <title>{`${row.date} ${money(row.amount)}`}</title>
        </circle>
      ))}
    </svg>
  );
}

/**
 * 카테고리별 매출 가로 막대 그래프(카테고리 이름이 길어도 읽기 쉽다). 막대마다 색을 달리한다.
 */
function BarSvg({
  rows,
  width,
  money,
  short,
}: {
  rows: Array<{ category: string; label: string; amount: number }>;
  width: number;
  money: (value: number) => string;
  short: (value: number) => string;
}) {
  // 왼쪽은 카테고리 이름, 아래는 금액 눈금 자리
  // 오른쪽은 가운데 정렬한 마지막 금액 눈금("3000만", "30000k")의 절반 폭이 잘리지 않게 둔다.
  const pad = { left: 88, right: 32, top: 8, bottom: 24 };
  const plotW = Math.max(0, width - pad.left - pad.right);
  const plotH = HEIGHT - pad.top - pad.bottom;
  const { top, ticks } = niceScale(Math.max(0, ...rows.map((row) => row.amount)));
  const x = (value: number) => pad.left + (plotW * value) / top;
  // 한 카테고리가 차지하는 높이와 그 안의 막대 두께(60%)
  const band = plotH / Math.max(1, rows.length);
  const bar = band * 0.6;
  return (
    <svg width={width} height={HEIGHT} fontSize={FONT} fill="currentColor" aria-hidden="true">
      {ticks.map((tick) => (
        <g key={tick}>
          <line x1={x(tick)} x2={x(tick)} y1={pad.top} y2={HEIGHT - pad.bottom} {...GRID} />
          <text x={x(tick)} y={HEIGHT - 6} textAnchor="middle">
            {short(tick)}
          </text>
        </g>
      ))}
      {rows.map((row, index) => {
        const center = pad.top + band * index + band / 2;
        return (
          <g key={row.category}>
            <text x={pad.left - 8} y={center} textAnchor="end" dominantBaseline="middle">
              {row.label}
            </text>
            <rect
              x={pad.left}
              y={center - bar / 2}
              width={Math.max(0, x(row.amount) - pad.left)}
              height={bar}
              rx={4}
              fill={COLORS[index % COLORS.length]}
            >
              <title>{`${row.label} ${money(row.amount)}`}</title>
            </rect>
          </g>
        );
      })}
    </svg>
  );
}

/**
 * 차트 둘(일별 매출 선 그래프, 카테고리별 매출 막대 그래프).
 * 차트는 눈으로만 읽을 수 있으므로 장식으로 숨기고(aria-hidden), 같은 숫자를 담은 표를 <details> 안에 함께 둔다.
 * 스크린 리더·키보드 사용자는 "표로 보기"를 펼쳐 같은 정보를 얻는다.
 */
export function AdminCharts({ data, days }: { data: AdminChartData; days: number }) {
  const t = useTranslations("admin");
  const tc = useTranslations("categories");
  const locale = useLocale();
  // 두 차트 상자의 너비(같은 칸 너비지만 화면이 넓으면 두 칸, 좁으면 한 칸이라 따로 잰다)
  const [lineRef, lineWidth] = useWidth();
  const [barRef, barWidth] = useWidth();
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
        {/* 차트는 눈으로 보는 장식이라 숨기고, 같은 숫자는 아래 "표로 보기"에 있다. */}
        <Box h="64" aria-hidden="true" ref={lineRef}>
          {lineWidth > 0 ? (
            <LineSvg rows={data.daily} width={lineWidth} money={money} short={short} />
          ) : null}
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
        <Box h="64" aria-hidden="true" ref={barRef}>
          {barWidth > 0 ? (
            <BarSvg rows={categoryRows} width={barWidth} money={money} short={short} />
          ) : null}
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
