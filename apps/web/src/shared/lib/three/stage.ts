/**
 * three.js 화면 셋(쇼핑몰 행성, 지형 지도, 이벤트 행성)이 똑같이 하던 일을 모은 도우미.
 * three.js의 기본 낱말: 장면(Scene)에 물체를 넣고, 카메라(Camera)로 바라보고, 렌더러(Renderer)가 캔버스에 그린다.
 */
import * as THREE from "three";

/**
 * 캔버스 크기가 바뀔 때마다 렌더러 해상도와 카메라 화면비를 맞춘다. 돌려준 함수를 부르면 지켜보기를 멈춘다.
 * `onResize`는 화면비에 따라 더 할 일이 있을 때 쓴다(예: 좁은 화면에서 카메라를 뒤로 물리기).
 */
export function fitToCanvas(
  renderer: THREE.WebGLRenderer,
  camera: THREE.PerspectiveCamera,
  canvas: HTMLCanvasElement,
  onResize?: (aspect: number) => void,
): () => void {
  // 캔버스의 CSS 크기에 그리기 해상도를 맞춘다. 세 번째 인자 false는 "CSS 크기는 건드리지 않는다"는 뜻이다.
  const resize = () => {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    camera.aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    onResize?.(camera.aspect);
    camera.updateProjectionMatrix();
  };
  resize();
  // ResizeObserver는 요소 크기가 바뀔 때마다 알려 준다(창 크기뿐 아니라 레이아웃이 바뀐 경우도 잡는다).
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  return () => observer.disconnect();
}

/**
 * 3D 좌표를 캔버스 위의 픽셀 좌표로 바꾼다(3D 물체 위에 HTML 요소를 겹쳐 놓을 때).
 * `point`의 값을 바꿔 쓰므로 프레임마다 같은 벡터를 넘기면 새 객체를 만들지 않는다.
 * `inFront`가 false면 카메라 뒤(또는 먼 평면 밖)라 그리면 안 된다.
 */
export function toCanvasPoint(
  point: THREE.Vector3,
  camera: THREE.Camera,
  canvas: HTMLCanvasElement,
): { x: number; y: number; inFront: boolean } {
  // project: 3D 좌표를 -1~1 범위의 화면 좌표(NDC)로 바꾼다. 이를 캔버스 픽셀로 옮긴다(y는 위아래가 반대라 뒤집는다).
  point.project(camera);
  return {
    x: ((point.x + 1) / 2) * canvas.clientWidth,
    y: ((1 - point.y) / 2) * canvas.clientHeight,
    inFront: point.z < 1,
  };
}

/** 장면에 쓴 도형·재질과 렌더러를 GPU에서 내린다(화면을 떠날 때. 내리지 않으면 이동할 때마다 메모리가 쌓인다). */
export function disposeStage(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
  scene.traverse((object) => {
    if (
      !(
        object instanceof THREE.Mesh ||
        object instanceof THREE.Line ||
        object instanceof THREE.Points
      )
    )
      return;
    object.geometry.dispose();
    const materials: THREE.Material[] = Array.isArray(object.material)
      ? object.material
      : [object.material];
    for (const material of materials) material.dispose();
  });
  renderer.dispose();
}
