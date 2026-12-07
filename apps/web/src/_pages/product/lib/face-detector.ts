/**
 * 얼굴 인식기(선글라스 가상 착용). TensorFlow.js와 BlazeFace 모델로 영상에서 두 눈의 위치를 찾는다.
 * 이 파일 전체가 "카메라 켜고 써 보기" 버튼을 누른 뒤에만 내려받힌다(try-on.tsx의 동적 import).
 */
import type { Point } from "./glasses";

// 안경 그리기 코드도 이 모듈과 함께 버튼을 누른 뒤에만 받도록 여기서 다시 내보낸다.
export { drawGlasses, placeGlasses } from "./glasses";

// 저장소에 넣어 둔 BlazeFace 모델(Google, Apache-2.0). 외부 주소로 받지 않아 오프라인에서도 된다.
export const FACE_MODEL_URL = "/models/blazeface/model.json";

// 얼굴 인식기의 모양. 인터페이스로 두면 테스트에서 가짜 인식기를 넣을 수 있다.
export interface FaceDetector {
  // 영상에서 가장 또렷한 얼굴의 두 눈 위치(영상 픽셀 좌표). 얼굴이 없으면 null
  findEyes(video: HTMLVideoElement): Promise<[Point, Point] | null>;
}

/**
 * 모델이 준 숫자 배열([x, y])을 좌표로 바꾼다. 값이 빠져 있으면 null.
 */
function toPoint(value: number[] | undefined): Point | null {
  const [x, y] = value ?? [];
  return x === undefined || y === undefined ? null : [x, y];
}

// 불러오는 중이거나 이미 불러온 인식기. 버튼을 여러 번 눌러도 한 번만 받는다.
let loading: Promise<FaceDetector> | null = null;

/**
 * 인식기를 불러온다. TensorFlow.js와 모델은 이때 처음 받는다(상품 화면 첫 로딩에 넣지 않는다).
 */
export function loadFaceDetector(): Promise<FaceDetector> {
  if (loading) return loading;
  const next = (async (): Promise<FaceDetector> => {
    // 세 라이브러리를 동시에 받는다. 가운데(CPU 백엔드)는 불러오기만 하면 등록되므로 값은 쓰지 않는다(쉼표 두 개로 건너뜀).
    const [tf, , blazeface] = await Promise.all([
      import("@tensorflow/tfjs-core"),
      import("@tensorflow/tfjs-backend-cpu"),
      import("@tensorflow-models/blazeface"),
    ]);
    // CPU 백엔드: WebGL 없이도 돌고 3D 화면과 GPU를 다투지 않는다. 얼굴 하나만 찾는다(maxFaces: 1).
    await tf.setBackend("cpu");
    const model = await blazeface.load({ modelUrl: FACE_MODEL_URL, maxFaces: 1 });
    return {
      async findEyes(video: HTMLVideoElement): Promise<[Point, Point] | null> {
        // 두 번째 인자 false: 결과를 텐서가 아닌 평범한 숫자 배열로 받는다.
        // BlazeFace의 landmarks는 [오른쪽 눈, 왼쪽 눈, 코, 입, 귀…] 순서라 앞의 둘이 두 눈이다.
        const [face] = await model.estimateFaces(video, false);
        const landmarks = face?.landmarks;
        if (!Array.isArray(landmarks)) return null;
        const a = toPoint(landmarks[0]);
        const b = toPoint(landmarks[1]);
        return a && b ? [a, b] : null;
      },
    };
    // 받다가 실패하면 자리를 비워 다음에 다시 시도할 수 있게 한다.
  })().catch((error: unknown) => {
    loading = null;
    throw error;
  });
  loading = next;
  return next;
}
