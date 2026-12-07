"use client";

/**
 * 상품 그림 크게 보기: 그림 위의 버튼을 누르면 네이티브 <dialog>로 그림을 크게 연다.
 * 그림 원본은 800px이라, "원래 크기"로 바꾸면 800px 그대로 두고 넘치는 부분은 스크롤한다(좁은 화면에서 확대 효과).
 */
import { Box, Button, chakra, Heading, HStack, IconButton } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";
import { LuMaximize2, LuX } from "react-icons/lu";

// Chakra 스타일 속성을 쓰는 네이티브 <dialog>·<img>
const Dialog = chakra("dialog");
const Img = chakra("img");

// 렌더 스튜디오가 만드는 그림의 한 변 길이(px)
const SOURCE_SIZE = 800;

export function ImageZoom({ src, name, alt }: { src: string; name: string; alt: string }) {
  const t = useTranslations("product.zoom");
  const dialogRef = useRef<HTMLDialogElement>(null);
  // 열려 있는지. 닫혀 있을 때는 안의 제목·그림을 그리지 않는다(숨은 중복 제목·그림이 생기지 않게).
  const [isOpen, setOpen] = useState(false);
  // true면 원래 크기(800px), false면 창에 맞춘 크기
  const [actual, setActual] = useState(false);

  function open() {
    setActual(false);
    setOpen(true);
    // showModal: 바깥을 가리고 초점을 대화상자 안에 가둔다. Escape로 닫히고, 닫히면 초점이 이 버튼으로 돌아간다.
    dialogRef.current?.showModal();
  }

  return (
    <>
      {/* 그림의 오른쪽 위에 겹치는 버튼(44px) */}
      <IconButton
        type="button"
        aria-label={t("open", { name })}
        aria-haspopup="dialog"
        onClick={open}
        position="absolute"
        top="3"
        right="3"
        size="lg"
        rounded="full"
        variant="subtle"
      >
        <LuMaximize2 aria-hidden="true" />
      </IconButton>
      <Dialog
        ref={dialogRef}
        aria-labelledby="image-zoom-title"
        // 닫힐 때(Escape 포함) 안의 내용을 치운다.
        onClose={() => setOpen(false)}
        p="0"
        border="none"
        rounded="xl"
        bg="bg"
        color="fg"
        width="min(92vw, 860px)"
        maxHeight="92dvh"
        css={{ "&::backdrop": { background: "rgb(0 0 0 / 0.7)" } }}
      >
        {isOpen ? (
          <>
            <HStack justify="space-between" gap="3" px="4" py="3">
              <Heading as="h2" id="image-zoom-title" size="md">
                {t("title", { name })}
              </Heading>
              <HStack gap="2">
                {/* aria-pressed: 지금 원래 크기인지 화면 읽기 프로그램에 알린다 */}
                <Button
                  type="button"
                  size="sm"
                  minH="11"
                  variant="outline"
                  aria-pressed={actual}
                  onClick={() => setActual((value) => !value)}
                >
                  {actual ? t("fit") : t("actual")}
                </Button>
                <IconButton
                  type="button"
                  aria-label={t("close")}
                  size="lg"
                  variant="ghost"
                  onClick={() => dialogRef.current?.close()}
                >
                  <LuX aria-hidden="true" />
                </IconButton>
              </HStack>
            </HStack>
            {/* 원래 크기일 때만 넘쳐 스크롤된다. 키보드로도 움직일 수 있게 이 영역에 초점이 간다. */}
            <Box
              role="region"
              aria-label={t("region")}
              tabIndex={actual ? 0 : -1}
              overflow="auto"
              maxHeight="calc(92dvh - 4.25rem)"
              bg="#e4e0d9"
              _focusVisible={{
                outline: "2px solid",
                outlineColor: "accent.fg",
                outlineOffset: "-2px",
              }}
            >
              {/* 대화상자를 연 뒤에만 보이는 그림이라 지연 로딩한다(이미 받은 상세 그림과 같은 파일이라 캐시에서 온다). */}
              <Img
                src={src}
                alt={alt}
                loading="lazy"
                display="block"
                aspectRatio="1"
                mx="auto"
                // 맞춤: 대화상자 너비와 남은 높이 중 작은 쪽에 맞춘다. 원래 크기: 800px 그대로(넘치면 스크롤).
                width={actual ? `${SOURCE_SIZE}px` : "100%"}
                maxWidth={actual ? "none" : "min(100%, calc(92dvh - 4.25rem))"}
              />
            </Box>
          </>
        ) : null}
      </Dialog>
    </>
  );
}
