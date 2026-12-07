/**
 * 가격표 컴포넌트 테스트. 스크린 리더가 읽는 글("20% 할인", "할인가", "정가")까지 확인한다.
 */
import { afterEach, expect, test } from "bun:test";
import { cleanup, screen } from "@testing-library/react";
import { renderWithProviders } from "@/shared/testing";
import { findProduct } from "../model/product";
import { PriceTag } from "./price-tag";

afterEach(cleanup);

test("할인 상품은 할인율·할인가·정가를 읽을 수 있게 보여 준다", () => {
  const product = findProduct("orbit-01-black");
  if (!product) throw new Error("상품 없음");
  renderWithProviders(<PriceTag product={product} />);
  expect(screen.getByText("20% 할인")).toBeDefined();
  expect(screen.getByText("₩231,200")).toBeDefined();
  expect(screen.getByText("₩289,000").tagName).toBe("DEL");
});

test("할인 없는 상품은 가격 하나만", () => {
  const product = findProduct("orbit-01-tortoise");
  if (!product) throw new Error("상품 없음");
  renderWithProviders(<PriceTag product={product} />);
  expect(screen.getByText("₩289,000")).toBeDefined();
  expect(screen.queryByText(/할인/)).toBeNull();
});
