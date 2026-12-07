/**
 * 브라우저가 WebGL(3D 그리기)을 쓸 수 있는지. 없으면 3D 대신 정적인 화면과 목록을 보여 준다.
 * 캔버스를 하나 만들어 WebGL 컨텍스트를 달라고 해 보는 것이 가장 확실한 확인법이다. 예외가 나도 false로 본다.
 */
export function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
