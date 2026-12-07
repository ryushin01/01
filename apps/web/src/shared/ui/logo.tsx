import Image from "next/image";

/**
 * 01 로고: 빨간 원형 "1" 심벌만 쓴다(대체 텍스트 "01"). 옆에 글자를 붙이지 않는다.
 * priority: 첫 화면에 보이는 그림이라 미루지 않고 바로 받는다.
 */
export function Logo({ size = 32 }: { size?: number }) {
  return <Image src="/brand/logo.svg" alt="01" width={size} height={size} priority />;
}
