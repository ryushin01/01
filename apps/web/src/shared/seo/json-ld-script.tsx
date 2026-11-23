import { type JsonLd, serializeJsonLd } from "./json-ld";

/** JSON-LD 구조화 데이터. 코드가 만든 값만 넣고 `<`는 이스케이프한다(린트 예외는 이 파일만). */
export function JsonLdScript({ data }: { data: JsonLd | readonly JsonLd[] }) {
  const list = Array.isArray(data) ? data : [data];
  return (
    <>
      {list.map((item) => {
        const json = serializeJsonLd(item);
        return (
          <script
            key={json}
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: json }}
          />
        );
      })}
    </>
  );
}
