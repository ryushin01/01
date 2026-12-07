/**
 * 주문 목록을 CSV(쉼표로 나눈 표 글)로 만든다. 엑셀·구글 시트에서 열 수 있다.
 */

// CSV 한 칸. 쉼표·큰따옴표·줄바꿈이 있으면 큰따옴표로 감싸고 안의 큰따옴표는 두 번 쓴다(CSV 규칙).
// 맨 앞이 = + - @이면 스프레드시트가 수식으로 읽으므로(수식 주입) 앞에 작은따옴표를 붙여 글자로 만든다.
function cell(value: string | number): string {
  let text = String(value);
  if (typeof value === "string" && /^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export interface CsvOrder {
  id: string;
  createdAt: Date;
  customer: string;
  total: number;
  status: string;
}

/**
 * 머리 줄 + 주문마다 한 줄. 날짜는 ISO 형식(2026-12-08T03:00:00.000Z)이라 어느 프로그램에서나 같은 값으로 읽힌다.
 * `header`는 화면 언어의 열 이름, `statusLabel`은 상태 값을 화면 언어의 이름으로 바꾸는 함수다.
 * 엑셀이 한글을 깨뜨리지 않게 맨 앞에 BOM(﻿, "이 글은 UTF-8"이라는 표시)을 붙인다.
 */
export function ordersCsv(
  orders: readonly CsvOrder[],
  header: readonly string[],
  statusLabel: (status: string) => string,
): string {
  const rows = orders.map((order) =>
    [
      order.id,
      order.createdAt.toISOString(),
      order.customer,
      order.total,
      statusLabel(order.status),
    ]
      .map(cell)
      .join(","),
  );
  return `﻿${[header.map(cell).join(","), ...rows].join("\r\n")}\r\n`;
}
