"use client";

/**
 * 선글라스 가상 착용: 카메라 영상 위에 그 상품의 선글라스를 겹쳐 그린다.
 */
import { Box, Button, HStack, Stack, Text } from "@chakra-ui/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import type { FaceDetector } from "../lib/face-detector";
import type { GlassesSpec } from "../lib/glasses";

// 진행 상태: 시작 전 → 불러오는 중 → 얼굴 찾는 중 ↔ 얼굴 찾음, 또는 권한 거부 · 오류
type Status = "idle" | "loading" | "searching" | "found" | "denied" | "error";

/**
 * 버튼을 누를 때만 카메라 권한을 묻고 TensorFlow.js를 불러온다(상품 화면을 열기만 해서는 아무것도 받지 않는다).
 * 영상은 브라우저 안에서만 처리하고 어디에도 보내거나 저장하지 않는다.
 * `load`는 얼굴 인식기를 불러오는 함수로, 기본값은 진짜 인식기다. 테스트는 가짜 인식기를 넘긴다(의존성 주입).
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
  // 영상(<video>)과 그 위에 겹친 그림판(<canvas>), 그리고 "멈추는 함수"를 담아 둘 ref
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stopRef = useRef<() => void>(() => {});
  // 카메라가 켜져 있는 상태인지
  const running = status === "loading" || status === "searching" || status === "found";

  // 화면을 떠날 때 카메라를 끈다. 이펙트가 돌려주는 함수가 정리 함수다(여기서는 할 일이 정리뿐이다).
  useEffect(() => () => stopRef.current(), []);

  /**
   * 시작: 카메라 켜기 → 인식기 불러오기 → 프레임마다 눈을 찾아 안경 그리기
   */
  async function start() {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    // 카메라를 쓸 수 없는 브라우저(또는 https가 아닌 주소)
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus("error");
      return;
    }
    setStatus("loading");
    let stream: MediaStream;
    try {
      // 앞쪽 카메라, 640×480이면 충분하다. 여기서 브라우저가 권한을 묻는다.
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
        audio: false,
      });
    } catch (error) {
      // 사용자가 거부했으면 "권한이 필요합니다", 그 밖(카메라 없음 등)은 오류 안내
      setStatus(
        error instanceof DOMException && error.name === "NotAllowedError" ? "denied" : "error",
      );
      return;
    }
    let frame = 0;
    let stopped = false;
    // 멈추는 방법을 먼저 정해 둔다: 루프 중단, 카메라 끄기(track.stop), 영상·그림 지우기
    stopRef.current = () => {
      stopped = true;
      cancelAnimationFrame(frame);
      for (const track of stream.getTracks()) track.stop();
      video.srcObject = null;
      canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    };
    try {
      video.srcObject = stream;
      // 인식기, 안경 그리기 코드, 영상 재생을 동시에 기다린다. 앞의 둘은 이때 처음 내려받는다.
      const [detector, { drawGlasses, placeGlasses }] = await Promise.all([
        load(),
        import("../lib/face-detector"),
        video.play(),
      ]);
      // 기다리는 사이에 멈췄으면 그만둔다.
      if (stopped) return;
      setStatus("searching");
      const ctx = canvas.getContext("2d");
      let found = false;
      // 프레임마다: 그림판 크기를 영상에 맞추고 → 눈을 찾고 → 지우고 → 안경을 그린다.
      const tick = async () => {
        if (stopped || !ctx) return;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const eyes = video.videoWidth ? await detector.findEyes(video) : null;
        if (stopped) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (eyes) drawGlasses(ctx, placeGlasses(eyes[0], eyes[1]), spec);
        // 얼굴을 찾았는지가 바뀔 때만 상태를 바꾼다(프레임마다 setState 하지 않는다).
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

  /**
   * 끄기: 카메라를 멈추고 처음 상태로
   */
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
      {/* 미리 보기 상자. 꺼져 있을 때도 <video>·<canvas>는 그려 두고 숨기기만 한다(ref가 늘 살아 있어야 start가 쓸 수 있다). */}
      <Box
        position="relative"
        overflow="hidden"
        rounded="lg"
        bg="bg.muted"
        aspectRatio="4 / 3"
        display={running ? "block" : "none"}
      >
        {/* 거울처럼 보이도록 영상과 그 위의 그림을 함께 좌우로 뒤집는다. muted·playsInline: 모바일에서 자동 재생이 막히지 않게 한다. */}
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
        {/* 켜져 있으면 "끄기", 꺼져 있으면 "카메라 켜고 써 보기" */}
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
      {/* 진행 안내(불러오는 중·얼굴 찾는 중·권한 필요…). role="status"라 바뀔 때마다 읽어 준다. minH로 자리를 잡아 화면이 밀리지 않는다. */}
      <Text role="status" fontSize="sm" minH="5">
        {status === "idle" ? "" : t(status, { name })}
      </Text>
    </Stack>
  );
}
