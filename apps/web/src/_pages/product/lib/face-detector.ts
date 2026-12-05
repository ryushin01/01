import type { Point } from "./glasses";

// 안경 그리기 코드도 이 모듈과 함께 버튼을 누른 뒤에만 받는다.
export { drawGlasses, placeGlasses } from "./glasses";

/** 저장소에 넣어 둔 BlazeFace 모델(Apache-2.0). 외부 주소로 받지 않아 오프라인에서도 된다. */
export const FACE_MODEL_URL = "/models/blazeface/model.json";

export interface FaceDetector {
  /** 영상에서 가장 또렷한 얼굴의 두 눈 위치(영상 픽셀 좌표). 얼굴이 없으면 null */
  findEyes(video: HTMLVideoElement): Promise<[Point, Point] | null>;
}

function toPoint(value: number[] | undefined): Point | null {
  const [x, y] = value ?? [];
  return x === undefined || y === undefined ? null : [x, y];
}

let loading: Promise<FaceDetector> | null = null;

/** TensorFlow.js와 모델은 착용 버튼을 누른 뒤에만 불러온다(상품 화면 첫 로딩에 넣지 않음). */
export function loadFaceDetector(): Promise<FaceDetector> {
  if (loading) return loading;
  const next = (async (): Promise<FaceDetector> => {
    const [tf, , blazeface] = await Promise.all([
      import("@tensorflow/tfjs-core"),
      import("@tensorflow/tfjs-backend-cpu"),
      import("@tensorflow-models/blazeface"),
    ]);
    await tf.setBackend("cpu");
    const model = await blazeface.load({ modelUrl: FACE_MODEL_URL, maxFaces: 1 });
    return {
      async findEyes(video: HTMLVideoElement): Promise<[Point, Point] | null> {
        const [face] = await model.estimateFaces(video, false);
        const landmarks = face?.landmarks;
        if (!Array.isArray(landmarks)) return null;
        const a = toPoint(landmarks[0]);
        const b = toPoint(landmarks[1]);
        return a && b ? [a, b] : null;
      },
    };
  })().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  loading = next;
  return next;
}
