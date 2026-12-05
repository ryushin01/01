/** 지금 주소(/orders/<번호>?paid=1)에서 주문 번호와 결제 완료 여부를 읽는다(정적 데모 주문 상세). */
export function readOrderLocation(pathname: string, search: string) {
  const id = decodeURIComponent(pathname.replace(/\/$/, "").split("/").at(-1) ?? "");
  return { id, paid: new URLSearchParams(search).get("paid") === "1" };
}
