"use client";

import { Badge, Box, Text } from "@chakra-ui/react";
import Image from "next/image";
import NextLink from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { type ReactNode, ViewTransition } from "react";
import { useEditedProduct } from "../model/edits";
import { pick } from "../model/localize";
import { type Product, productImagePath, productImageTransitionName } from "../model/product";
import { PriceTag } from "./price-tag";

/**
 * 상품 카드. 카드 전체가 상세 화면으로 가는 링크 하나다.
 * (그림·이름·가격을 따로 링크로 만들면 Tab으로 지날 때 같은 곳으로 가는 링크를 세 번 만나게 된다.)
 */
export function ProductCard({
  product: original,
  priority = false,
  morph = true,
  action,
}: {
  product: Product;
  priority?: boolean;
  // 상세 화면으로 갈 때 그림이 이어지게 할지(화면 전환). 한 화면에 같은 상품 카드가 두 번 나올 수 있는 곳에서는
  // 한쪽을 false로 둔다. 전환 이름이 겹치면 브라우저가 전환을 통째로 건너뛰기 때문이다.
  morph?: boolean;
  // 카드 그림 오른쪽 위에 겹쳐 놓을 조작 요소(예: 찜 버튼). 카드 전체가 링크라 버튼을 그 안에 넣을 수 없어
  // (링크 안의 버튼은 올바른 HTML이 아니다) 링크 옆에 따로 두고 위치만 겹친다.
  action?: ReactNode;
}) {
  const locale = useLocale();
  // 관리자가 고친 이름·정가가 있으면 그 값으로 그린다.
  const product = useEditedProduct(original);
  const t = useTranslations("categories");
  const name = pick(product.name, locale);
  // 상품 그림 부분. 아래에서 화면 전환으로 감쌀지 말지만 달라지므로 변수에 담아 두 번 쓰지 않게 한다.
  const image = (
    <Box position="relative" aspectRatio="1" overflow="hidden" rounded="md" bg="#e4e0d9">
      {/* alt="": 바로 아래에 상품 이름이 글로 있으므로 그림은 장식으로 둔다(같은 이름을 두 번 읽지 않게). */}
      {/* fill: 부모 상자를 꽉 채운다. sizes: 화면 너비에 따라 그림이 차지하는 크기를 브라우저에 알려 준다. */}
      <Image
        src={productImagePath(product.slug)}
        alt=""
        fill
        sizes="(max-width: 768px) 50vw, 25vw"
        priority={priority}
        style={{ objectFit: "cover" }}
      />
      {/* 할인 딱지. 가격표(PriceTag)가 할인율을 읽어 주므로 여기서는 숨긴다. */}
      {product.discountRate > 0 ? (
        <Badge
          position="absolute"
          top="2"
          left="2"
          bg="mars.800"
          color="white"
          fontWeight="800"
          aria-hidden="true"
        >
          -{product.discountRate}%
        </Badge>
      ) : null}
    </Box>
  );
  const card = (
    // asChild: Box의 스타일을 자식(NextLink의 <a>)에 그대로 입힌다. div 안에 a를 한 겹 더 만들지 않는다.
    <Box
      asChild
      display="flex"
      flexDirection="column"
      gap="3"
      rounded="lg"
      borderWidth="1px"
      borderColor="border"
      bg="bg.panel"
      p="3"
      transition="border-color 0.2s, transform 0.2s"
      _hover={{ borderColor: "accent.solid", transform: "translateY(-2px)" }}
      height="full"
    >
      <NextLink href={`/shop/products/${product.slug}`}>
        {morph ? (
          // <ViewTransition name>: 다음 화면에 같은 이름이 있으면 브라우저가 "같은 물건"으로 보고 자리·크기를 이어 준다.
          // share: 같은 이름의 짝이 있을 때의 전환 종류. default="none": 그 밖의 전환(다른 화면 이동)에는 끼어들지 않는다.
          <ViewTransition
            name={productImageTransitionName(product.slug)}
            share="product-image"
            default="none"
          >
            {image}
          </ViewTransition>
        ) : (
          image
        )}
        <Box>
          <Text fontSize="xs" color="fg.muted" letterSpacing="0.08em" textTransform="uppercase">
            {t(`${product.category}.name`)}
          </Text>
          {/* lineClamp={2}: 이름이 길면 두 줄까지만 보이고 말줄임표가 붙는다. */}
          <Text fontWeight="700" lineClamp={2}>
            {name}
          </Text>
        </Box>
        {/* mt="auto": 남는 세로 공간을 위에 몰아 가격을 카드 맨 아래에 붙인다(카드마다 이름 길이가 달라도 가격 줄이 맞는다). */}
        <Box mt="auto">
          <PriceTag product={product} />
        </Box>
      </NextLink>
    </Box>
  );
  if (!action) return card;
  return (
    // position="relative": 안쪽의 absolute 요소(조작 요소)가 이 상자를 기준으로 자리 잡는다.
    <Box position="relative" height="full">
      {card}
      <Box position="absolute" top="5" right="5" zIndex="1">
        {action}
      </Box>
    </Box>
  );
}
