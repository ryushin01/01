import type { Metadata } from "next";

/** 화면별 metadata: 설명·canonical·Open Graph를 한꺼번에 채운다(주소는 metadataBase 기준 상대 경로). */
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
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName,
      title,
      description,
      url: path,
      // 화면에서 openGraph를 정하면 루트의 파일 규약 이미지가 빠지므로 같은 이미지를 다시 가리킨다.
      images: [
        { url: "/opengraph-image.png", width: 1200, height: 630, alt: `${siteName} · ${title}` },
      ],
      locale: input.locale === "en" ? "en_US" : "ko_KR",
    },
  };
}
