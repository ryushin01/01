import { type JsonLd, serializeJsonLd } from "./json-ld";

/**
 * JSON-LD를 <script> 태그로 그린다.
 * React는 원래 글자를 안전하게 바꿔 넣지만 <script> 안의 JSON은 그대로 넣어야 해서 dangerouslySetInnerHTML을 쓴다.
 * 그래서 넣는 값은 코드가 만든 것뿐이고 `<`는 serializeJsonLd가 이스케이프한다(이 린트 예외는 이 파일과 Emotion 레지스트리뿐).
 */
export function JsonLdScript({ data }: { data: JsonLd | readonly JsonLd[] }) {
  // 하나든 여러 개든 배열로 맞춰 같은 코드로 그린다.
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
