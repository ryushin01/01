/**
 * 관리 화면 모델 테스트: 기간 값 읽기, 주문 CSV 만들기
 */
import { expect, test } from "bun:test";
import { ordersCsv } from "./csv";
import { parsePeriod } from "./period";

test("기간은 7·30·90일만 받고 나머지는 30일", () => {
  expect(parsePeriod("7")).toBe(7);
  expect(parsePeriod("90")).toBe(90);
  expect(parsePeriod("365")).toBe(30);
  expect(parsePeriod(null)).toBe(30);
});

test("CSV는 머리 줄과 주문마다 한 줄이고, 특수 글자와 수식 주입을 막는다", () => {
  const csv = ordersCsv(
    [
      {
        id: "ord-1",
        createdAt: new Date("2026-12-08T03:00:00.000Z"),
        customer: '김 "데모", 손님',
        total: 12000,
        status: "paid",
      },
      {
        id: "ord-2",
        createdAt: new Date(0),
        customer: "=HYPERLINK(1)",
        total: 0,
        status: "cancelled",
      },
    ],
    ["번호", "날짜", "고객", "금액", "상태"],
    (status) => (status === "paid" ? "결제 완료" : "취소"),
  );
  expect(csv.startsWith("﻿번호,날짜,고객,금액,상태\r\n")).toBe(true);
  expect(csv).toContain('ord-1,2026-12-08T03:00:00.000Z,"김 ""데모"", 손님",12000,결제 완료');
  expect(csv).toContain("ord-2,1970-01-01T00:00:00.000Z,'=HYPERLINK(1),0,취소");
  expect(csv.endsWith("\r\n")).toBe(true);
});
