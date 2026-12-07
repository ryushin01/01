/**
 * 브라우저 주소(/orders/<번호>?paid=1)에서 주문 번호와 "방금 결제했는지"를 읽는다(정적 데모의 주문 상세).
 * window를 직접 읽지 않고 글자를 인자로 받아 테스트하기 쉽다.
 */
export function readOrderLocation(pathname: string, search: string) {
  // 끝의 "/"를 떼고 마지막 조각을 주문 번호로 본다. decodeURIComponent는 주소에서 %로 바뀐 글자를 되돌린다.
  const id = decodeURIComponent(pathname.replace(/\/$/, "").split("/").at(-1) ?? "");
  return { id, paid: new URLSearchParams(search).get("paid") === "1" };
}
