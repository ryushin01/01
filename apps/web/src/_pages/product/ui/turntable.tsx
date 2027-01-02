"use client";

/**
 * 상품 사진 아래의 다이얼로 상품을 한 바퀴 돌려 본다. 돌리는 만큼 상품도 똑같이 돈다.
 * 그림(한 바퀴 16장)은 다이얼에 손을 대거나 초점이 온 뒤에 받고, 받기 전에는 처음 사진이 그대로 보인다.
 */
import { Box } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Dial } from "@/shared/ui";
import { frameOf, framePosition, TURN } from "../model/turn";

const DEGREES = 360 / TURN.frames;

export function Turntable({ slug, name }: { slug: string; name: string }) {
  const t = useTranslations("product.turn");
  const [turned, setTurned] = useState(0);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const frame = frameOf(turned);
  const src = `/turn/${slug}.webp`;
  return (
    <>
      {loading ? (
        // 그림을 미리 받고, 다 받으면 배경으로 쓴다.
        // biome-ignore lint/performance/noImgElement: 보이지 않는 미리 받기용 그림이다.
        <img src={src} alt="" hidden onLoad={() => setReady(true)} />
      ) : null}
      {ready ? (
        <Box
          position="absolute"
          insetX="0"
          top="0"
          aspectRatio="1"
          roundedTop="xl"
          bgImage={`url(${src})`}
          bgSize={`${TURN.columns * 100}%`}
          style={{ backgroundPosition: framePosition(frame) }}
          data-frame={frame}
        />
      ) : null}
      <Box position="absolute" insetX="0" bottom="0">
        <Dial
          plain
          loop
          live
          label={t("label", { name })}
          value={turned}
          gap={DEGREES}
          steps={TURN.frames}
          onTurn={setTurned}
          onReady={() => setLoading(true)}
          marks={Array.from({ length: TURN.frames / 2 }, (_, index) => ({
            at: index * 2,
            // 바늘 바로 아래의 눈금 글은 가운데의 큰 숫자와 같아서 감춘다.
            content:
              index * 2 === frame ? null : <span aria-hidden="true">{index * 2 * DEGREES}°</span>,
          }))}
          title={`${frame * DEGREES}°`}
          note={t("note")}
        />
      </Box>
    </>
  );
}
