/**
 * 찜 버튼 테스트: 누르면 켜지고(aria-pressed) 브라우저 저장소에 남으며, 다시 누르면 풀린다.
 */
import { afterEach, expect, test } from "bun:test";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/shared/testing";
import { WISHLIST_STORAGE_KEY, wishlistActions } from "../model/store";
import { WishButton } from "./wish-button";

afterEach(() => {
  cleanup();
  wishlistActions.clear();
});

test("누르면 찜이 켜지고 저장되며, 다시 누르면 풀린다", async () => {
  const user = userEvent.setup();
  renderWithProviders(<WishButton slug="orbit-01-black" name="오빗 01" />);
  const button = screen.getByRole("button", { name: "오빗 01 찜하기" });
  expect(button.getAttribute("aria-pressed")).toBe("false");

  await user.click(button);
  await waitFor(() => expect(button.getAttribute("aria-pressed")).toBe("true"));
  expect(JSON.parse(window.localStorage.getItem(WISHLIST_STORAGE_KEY) ?? "[]")).toEqual([
    "orbit-01-black",
  ]);

  await user.click(button);
  await waitFor(() => expect(button.getAttribute("aria-pressed")).toBe("false"));
});
