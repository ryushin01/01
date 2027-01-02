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

/**
 * 진짜 그래픽 장치가 그리는지. 소프트웨어로 흉내 내는 환경에서는 한 장을 그리는 데도 오래 걸린다.
 */
export function hasFastGraphics(): boolean {
  const context = document
    .createElement("canvas")
    .getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  if (!context) return false;
  const info = context.getExtension("WEBGL_debug_renderer_info");
  const name = String(context.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : context.RENDERER));
  context.getExtension("WEBGL_lose_context")?.loseContext();
  return !/swiftshader|llvmpipe|software|basic render/i.test(name);
}
