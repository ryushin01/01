/**
 * "같은 상품 다시 담기" 테스트: 누르면 살 수 있는 품목만 장바구니에 담기고 결과를 알린다.
 */
import { afterEach, beforeEach, expect, test } from "bun:test";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { cartActions } from "@/entities/cart";
import { PRODUCTS } from "@/entities/product";
import { renderWithProviders } from "@/shared/testing";
import { ReorderButton } from "./reorder-button";

const [first, second] = PRODUCTS;
if (!first || !second) throw new Error("상품이 둘 이상 있어야 한다");

beforeEach(() => {
  window.localStorage.clear();
  cartActions.clear();
});
afterEach(cleanup);

test("품목을 장바구니에 담고 담은 수와 장바구니 링크를 알린다", async () => {
  const user = userEvent.setup();
  renderWithProviders(
    <ReorderButton
      items={[
        { productSlug: first.slug, quantity: 2 },
        { productSlug: second.slug, quantity: 1 },
      ]}
    />,
  );
  await user.click(screen.getByRole("button", { name: "같은 상품 다시 담기" }));

  expect(screen.getByRole("status").textContent).toContain("2개 품목을 장바구니에 담았습니다");
  expect(screen.getByRole("link", { name: "장바구니 보기" }).getAttribute("href")).toBe("/cart");
  expect(JSON.parse(window.localStorage.getItem("01-cart") ?? "[]")).toEqual([
    { slug: first.slug, quantity: 2 },
    { slug: second.slug, quantity: 1 },
  ]);
});

test("지워진 상품은 빼고 뺀 수를 함께 알린다", async () => {
  const user = userEvent.setup();
  renderWithProviders(
    <ReorderButton
      items={[
        { productSlug: "no-such-product", quantity: 1 },
        { productSlug: first.slug, quantity: 1 },
      ]}
    />,
  );
  await user.click(screen.getByRole("button", { name: "같은 상품 다시 담기" }));

  const status = screen.getByRole("status").textContent ?? "";
  expect(status).toContain("1개 품목을 장바구니에 담았습니다");
  expect(status).toContain("1개 품목은 지금 살 수 없어 뺐습니다");
});

test("살 수 있는 품목이 하나도 없으면 담지 않고 알린다", async () => {
  const user = userEvent.setup();
  renderWithProviders(<ReorderButton items={[{ productSlug: "no-such-product", quantity: 1 }]} />);
  await user.click(screen.getByRole("button", { name: "같은 상품 다시 담기" }));

  expect(screen.getByRole("status").textContent).toContain("지금 다시 살 수 있는 상품이 없습니다");
  expect(screen.queryByRole("link", { name: "장바구니 보기" })).toBeNull();
  expect(window.localStorage.getItem("01-cart") ?? "[]").toBe("[]");
});
