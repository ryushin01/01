/** 브라우저가 WebGL을 쓸 수 있는지(없으면 3D 대신 정적인 화면을 보여 준다) */
export function supportsWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}
