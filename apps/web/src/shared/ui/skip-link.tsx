import { Link } from "@chakra-ui/react";

/**
 * 본문 바로가기 링크(접근성). 평소에는 화면 위로 숨겨 두고(top: -20), Tab으로 초점이 오면 내려온다.
 * 키보드·스크린 리더 사용자가 화면마다 메뉴를 다시 지나지 않아도 된다. `#main`은 본문 <main id="main">을 가리킨다.
 */
export function SkipLink({ label }: { label: string }) {
  return (
    <Link
      href="#main"
      position="absolute"
      left="4"
      top="-20"
      zIndex="skipLink"
      bg="accent.solid"
      color="accent.contrast"
      px="4"
      py="2"
      rounded="md"
      fontWeight="700"
      _focusVisible={{ top: "4" }}
    >
      {label}
    </Link>
  );
}
