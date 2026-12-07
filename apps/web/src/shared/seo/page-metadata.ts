import type { Metadata } from "next";

/**
 * 화면별 metadata를 한 번에 채운다: 제목·설명·대표 주소(canonical)·Open Graph.
 * 주소는 상대 경로로 적고, 루트 레이아웃의 metadataBase가 절대 주소로 바꿔 준다.
 */
export function pageMetadata(input: {
  title: string;
  description: string;
  path: string;
  siteName: string;
  locale: string;
}): Metadata {
  const { title, description, path, siteName } = input;
  return {
    title,
    description,
    // canonical: 같은 내용이 여러 주소로 열려도 "대표 주소는 이것"이라고 검색 엔진에 알린다.
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName,
      title,
      description,
      url: path,
      // 화면에서 openGraph를 정하면 루트의 파일 규약 그림(app/opengraph-image.png)이 빠지므로 같은 그림을 다시 가리킨다.
      images: [
        { url: "/opengraph-image.png", width: 1200, height: 630, alt: `${siteName} · ${title}` },
      ],
      locale: input.locale === "en" ? "en_US" : "ko_KR",
    },
  };
}
