// `/event/<카테고리>`: 카테고리별 할인 목록. 대괄호 폴더 `[category]`는 주소의 그 자리 값을 params로 받는다.
// generateStaticParams는 "미리 만들어 둘 주소 목록"으로, 정적 데모가 여섯 카테고리 화면을 빌드 때 만든다.
export {
  EventDealsPage as default,
  generateMetadata,
  generateStaticParams,
} from "@/_pages/event-deals";
