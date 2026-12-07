"use client";

/**
 * 찜 버튼(하트). 누를 때마다 찜 목록에 넣거나 뺀다.
 */
import { IconButton } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { LuHeart } from "react-icons/lu";
import { useWishlist, wishlistActions } from "../model/store";

export function WishButton({ slug, name }: { slug: string; name: string }) {
  const t = useTranslations("wishlist");
  const on = useWishlist().includes(slug);
  return (
    // aria-pressed: "켜짐/꺼짐이 있는 버튼"임을 알린다. 이름("○○ 찜하기")은 그대로 두고 상태만 바뀐다.
    // 그림 위에 겹쳐 놓일 수 있어 반투명 바탕을 깔아 어떤 그림 위에서도 보이게 한다.
    <IconButton
      type="button"
      variant="outline"
      size="sm"
      rounded="full"
      bg="bg/80"
      borderColor={on ? "accent.solid" : "border"}
      color={on ? "accent.fg" : "fg"}
      aria-pressed={on}
      aria-label={t("toggle", { name })}
      onClick={() => wishlistActions.toggle(slug)}
    >
      {/* 찜한 상태면 하트 속을 채운다(색만으로 구분하지 않게 모양도 바꾼다). */}
      <LuHeart aria-hidden="true" fill={on ? "currentColor" : "none"} />
    </IconButton>
  );
}
