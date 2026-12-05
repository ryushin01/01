"use client";

import { Box, Button, HStack, Stack, Text } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { FaceDetector } from "../lib/face-detector";
import type { GlassesSpec } from "../lib/glasses";

type Status = "idle" | "loading" | "searching" | "found" | "denied" | "error";

/**
 * 선글라스 가상 착용. 버튼을 누를 때만 카메라 권한을 묻고 TensorFlow.js를 불러온다.
 * 영상은 브라우저 안에서만 처리하고 어디에도 보내거나 저장하지 않는다.
 */
export function TryOn({
  spec,
  name,
  load = () => import("../lib/face-detector").then((module) => module.loadFaceDetector()),
}: {
  spec: GlassesSpec;
  name: string;
  load?: () => Promise<FaceDetector>;
}) {
  const t = useTranslations("product.tryOn");
  const [status, setStatus] = useState<Status>("idle");
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stopRef = useRef<() => void>(() => {});
  const running = status === "loading" || status === "searching" || status === "found";

  useEffect(() => () => stopRef.current(), []);

  async function start() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      return;
    }
    setStatus("loading");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
        audio: false,
      });
    } catch (error) {
      setStatus(
        error instanceof DOMException && error.name === "NotAllowedError" ? "denied" : "error",
      );
      return;
    }
    let frame = 0;
    let stopped = false;
    stopRef.current = () => {
      stopped = true;
      cancelAnimationFrame(frame);
      for (const track of stream.getTracks()) track.stop();
      video.srcObject = null;
      canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    };
    try {
      video.srcObject = stream;
      // 얼굴 인식과 안경 그리기 코드는 버튼을 누른 뒤에만 받는다.
      const [detector, { drawGlasses, placeGlasses }] = await Promise.all([
        load(),
        import("../lib/face-detector"),
        video.play(),
      ]);
      if (stopped) return;
      setStatus("searching");
      const ctx = canvas.getContext("2d");
      let found = false;
      const tick = async () => {
        if (stopped || !ctx) return;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const eyes = video.videoWidth ? await detector.findEyes(video) : null;
        if (stopped) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (eyes) drawGlasses(ctx, placeGlasses(eyes[0], eyes[1]), spec);
        if (Boolean(eyes) !== found) {
          found = Boolean(eyes);
          setStatus(found ? "found" : "searching");
        }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    } catch {
      stopRef.current();
      setStatus("error");
    }
  }

  function stop() {
    stopRef.current();
    setStatus("idle");
  }

  return (
    <Stack as="section" aria-labelledby="try-on-title" gap="3">
      <Text as="h2" id="try-on-title" fontWeight="600">
        {t("title")}
      </Text>
      <Text fontSize="sm" color="fg.muted">
        {t("privacy")}
      </Text>
      <Box
        position="relative"
        overflow="hidden"
        rounded="lg"
        bg="bg.muted"
        aspectRatio="4 / 3"
        display={running ? "block" : "none"}
      >
        {/* 거울처럼 보이도록 영상과 그림을 함께 좌우로 뒤집는다 */}
        <video
          ref={videoRef}
          aria-label={t("preview")}
          muted
          playsInline
          style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)" }}
        />
        <canvas
          ref={canvasRef}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: "scaleX(-1)",
          }}
        />
      </Box>
      <HStack>
        {running ? (
          <Button type="button" variant="outline" rounded="full" onClick={stop}>
            {t("stop")}
          </Button>
        ) : (
          <Button type="button" variant="outline" rounded="full" onClick={start}>
            {t("start")}
          </Button>
        )}
      </HStack>
      <Text role="status" fontSize="sm" minH="5">
        {status === "idle" ? "" : t(status, { name })}
      </Text>
    </Stack>
  );
}
