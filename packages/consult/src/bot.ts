/**
 * 상담 봇의 응답 규칙. 키워드로 "무엇을 묻는지"(의도)를 알아내고 정해 둔 답이나 추천 상품을 돌려준다.
 * AI 모델이 아니라 규칙이므로 네트워크 없이 브라우저에서도 똑같이 돈다(오프라인 요건).
 */
import type { ConsultLocale, ProductCard } from "./protocol";

// 봇이 상품을 고를 때 쓰는 최소 정보. 상품 전체(Product)에 기대지 않아 이 패키지가 catalog 패키지를 몰라도 된다.
export interface BotCatalogItem {
  slug: string;
  name: { ko: string; en: string };
  category: string;
  occasions: readonly string[];
  price: number;
  discountRate: number;
}

/**
 * 봇의 답 한 번: 의도, 글, 이어서 물을 질문, 추천 상품
 */
export interface BotReply {
  intent: BotIntent;
  text: string;
  suggestions: string[];
  products: ProductCard[];
}

/**
 * 봇이 알아듣는 의도. 유니온 타입이라 오타를 내면 컴파일에서 걸린다.
 */
export type BotIntent =
  | "greeting"
  | "shipping"
  | "returns"
  | "sizing"
  | "payment"
  | "order"
  | "event"
  | "recommend"
  | "agent"
  | "fallback";

// 한국어·영어 글 한 쌍. Record<키, 값>은 "이 키들을 모두 가진 객체"다.
type Localized = Record<ConsultLocale, string>;

// 카테고리 키워드(한국어·영어). 위에서부터 먼저 맞는 것을 쓴다.
const CATEGORY_KEYWORDS: ReadonlyArray<{ category: string; words: readonly string[] }> = [
  { category: "sunglasses", words: ["선글라스", "안경", "선글", "sunglass", "glasses", "eyewear"] },
  {
    category: "suits",
    words: ["정장", "슈트", "수트", "자켓", "재킷", "suit", "jacket", "blazer"],
  },
  { category: "ties", words: ["넥타이", "타이", "tie", "necktie"] },
  { category: "bracelets", words: ["팔찌", "뱅글", "bracelet", "bangle", "cuff"] },
  { category: "rings", words: ["반지", "링", "ring", "signet"] },
  { category: "necklaces", words: ["목걸이", "체인", "펜던트", "necklace", "chain", "pendant"] },
];

// 자리(상황) 키워드
const OCCASION_KEYWORDS: ReadonlyArray<{ occasion: string; words: readonly string[] }> = [
  { occasion: "wedding", words: ["결혼", "웨딩", "하객", "wedding"] },
  {
    occasion: "business",
    words: ["출근", "면접", "회사", "비즈니스", "business", "interview", "office"],
  },
  { occasion: "party", words: ["파티", "모임", "연말", "party", "gala"] },
  { occasion: "daily", words: ["데일리", "평소", "일상", "여행", "daily", "casual", "travel"] },
];

// 의도 키워드. 순서가 곧 우선순위다: "상담원 연결"이 맨 위라 다른 낱말과 함께 와도 상담원 연결로 본다.
const INTENT_KEYWORDS: ReadonlyArray<{ intent: BotIntent; words: readonly string[] }> = [
  { intent: "agent", words: ["상담원", "사람", "직원", "연결", "agent", "human", "person"] },
  {
    intent: "shipping",
    words: ["배송", "택배", "도착", "언제 와", "shipping", "delivery", "arrive"],
  },
  { intent: "returns", words: ["반품", "교환", "환불", "return", "exchange", "refund"] },
  { intent: "sizing", words: ["사이즈", "치수", "크기", "핏", "size", "fit", "measure"] },
  { intent: "payment", words: ["결제", "카드", "할부", "payment", "pay", "card"] },
  { intent: "order", words: ["주문", "주문 내역", "order", "tracking"] },
  {
    intent: "event",
    words: ["이벤트", "할인", "세일", "쿠폰", "event", "sale", "discount", "coupon"],
  },
  {
    intent: "recommend",
    words: ["추천", "골라", "어울", "뭐가 좋", "recommend", "suggest", "match"],
  },
  { intent: "greeting", words: ["안녕", "하이", "hello", "hi", "hey"] },
];

// 대화창 아래에 보이는 "자주 묻는 질문" 버튼
const SUGGESTIONS: Record<ConsultLocale, string[]> = {
  ko: ["결혼식 하객 룩 추천", "배송은 얼마나 걸려요?", "정장 사이즈 고르는 법", "이벤트 할인 보기"],
  en: ["Wedding guest look", "How long is shipping?", "Suit size guide", "Show event deals"],
};

// 의도별 정해진 답. 추천(recommend)은 상품을 골라야 해서 여기서 뺀다(Exclude).
const TEXT: Record<Exclude<BotIntent, "recommend">, Localized> = {
  greeting: {
    ko: "안녕하세요, 01 상담 봇입니다. 상품 추천, 배송, 교환·반품, 사이즈를 도와 드릴게요.",
    en: "Hello, this is the 01 assistant. I can help with picks, shipping, returns and sizing.",
  },
  shipping: {
    ko: "오후 2시 전 결제하면 당일 출고되고, 보통 1~2일 안에 도착합니다. 5만 원 이상은 무료 배송입니다.",
    en: "Orders paid before 2 p.m. ship the same day and usually arrive in 1–2 days. Shipping is free over ₩50,000.",
  },
  returns: {
    ko: "받은 날부터 7일 안에 마이페이지 주문 내역에서 교환·반품을 신청할 수 있습니다. 각인한 반지는 교환만 됩니다.",
    en: "You can request an exchange or return within 7 days from your order history. Engraved rings can only be exchanged.",
  },
  sizing: {
    ko: "정장은 가슴둘레(cm)를 2로 나눈 값이 사이즈입니다(예: 100cm → 50). 반지는 실이나 종이띠로 손가락 둘레를 재서 알려 주세요.",
    en: "For suits, your size is chest circumference (cm) ÷ 2 (e.g. 100 cm → 50). For rings, measure your finger with a strip of paper and tell us the length.",
  },
  payment: {
    ko: "카드, 계좌이체, 간편결제를 지원합니다. 지금은 시험 결제 모드라 실제로 돈이 나가지 않습니다.",
    en: "We accept cards, bank transfer and wallets. Payments are in test mode, so no real money is charged.",
  },
  order: {
    ko: "주문 상태는 로그인 뒤 ‘주문 내역’에서 볼 수 있습니다. 주문 번호를 알려 주시면 상담원이 확인해 드려요.",
    en: "You can track orders under ‘Orders’ after signing in. Share your order number and an agent will check it.",
  },
  event: {
    ko: "이벤트 페이지에서 행성을 고르면 카테고리별 할인 상품을 볼 수 있어요. 지금 할인 폭이 큰 상품을 골라 드릴게요.",
    en: "Pick a planet on the event page to see category deals. Here are the biggest discounts right now.",
  },
  agent: {
    ko: "상담원 연결을 요청했습니다. 평일 10~18시에는 몇 분 안에 답해 드리고, 그 밖에는 다음 영업일에 연락드립니다.",
    en: "We've asked an agent to join. On weekdays 10:00–18:00 we reply within minutes; otherwise on the next business day.",
  },
  fallback: {
    ko: "제가 잘 이해하지 못했어요. 아래 질문 중에서 골라 주시거나, 찾는 상품 종류(예: 선글라스, 넥타이)를 알려 주세요.",
    en: "Sorry, I didn't catch that. Pick a question below or tell me what you're looking for (e.g. sunglasses, ties).",
  },
};

// 추천 상품 앞에 붙는 한 줄
const RECOMMEND_TEXT: Localized = {
  ko: "이런 상품은 어떠세요?",
  en: "How about these?",
};

/**
 * 글에 낱말 중 하나라도 들어 있는지
 */
function includesAny(text: string, words: readonly string[]): boolean {
  return words.some((word) => text.includes(word));
}

/**
 * 글에서 카테고리를 찾는다. 영어는 대소문자를 가리지 않게 소문자로 바꿔 비교한다.
 */
export function detectCategory(text: string): string | null {
  const lower = text.toLowerCase();
  return CATEGORY_KEYWORDS.find((entry) => includesAny(lower, entry.words))?.category ?? null;
}

/**
 * 글에서 자리(상황)를 찾는다.
 */
export function detectOccasion(text: string): string | null {
  const lower = text.toLowerCase();
  return OCCASION_KEYWORDS.find((entry) => includesAny(lower, entry.words))?.occasion ?? null;
}

/**
 * 글의 의도를 정한다. 아무 키워드도 없으면 fallback("잘 이해하지 못했어요").
 */
export function detectIntent(text: string): BotIntent {
  const lower = text.toLowerCase();
  const matched = INTENT_KEYWORDS.find((entry) => includesAny(lower, entry.words));
  if (matched) return matched.intent;
  // "넥타이 보여 줘"처럼 상품 종류나 상황만 말해도 추천으로 본다.
  if (detectCategory(lower) || detectOccasion(lower)) return "recommend";
  return "fallback";
}

/**
 * 할인가(100원 단위로 내림). catalog의 salePrice와 같은 식이지만, 이 패키지가 catalog에 기대지 않도록 따로 둔다.
 */
export function salePriceOf(item: Pick<BotCatalogItem, "price" | "discountRate">): number {
  return Math.floor((item.price * (100 - item.discountRate)) / 100 / 100) * 100;
}

/**
 * 상품 정보를 대화창에 보낼 요약(이름은 그 언어로)으로 바꾼다.
 */
function toCard(item: BotCatalogItem, locale: ConsultLocale): ProductCard {
  return {
    slug: item.slug,
    name: item.name[locale],
    price: item.price,
    salePrice: salePriceOf(item),
  };
}

/**
 * 카테고리·자리에 맞는 상품을 점수순으로 최대 3개 고른다.
 */
export function pickProducts(
  catalog: readonly BotCatalogItem[],
  options: { category: string | null; occasion: string | null },
  limit = 3,
): BotCatalogItem[] {
  const scored = catalog.map((item) => {
    // 기본 점수는 할인율(0~0.7), 카테고리가 맞으면 +10, 자리가 맞으면 +5
    let score = item.discountRate / 100;
    if (options.category && item.category === options.category) score += 10;
    if (options.occasion && item.occasions.includes(options.occasion)) score += 5;
    return { item, score };
  });
  // 카테고리를 말했으면 그 카테고리만 남긴다(넥타이를 물었는데 반지를 권하지 않게).
  const filtered = scored.filter(({ item }) =>
    options.category ? item.category === options.category : true,
  );
  return filtered
    .sort((a, b) => b.score - a.score || a.item.slug.localeCompare(b.item.slug))
    .slice(0, limit)
    .map(({ item }) => item);
}

/**
 * 손님 메시지에 대한 봇의 답을 만든다. 서버(Socket.IO·MQTT)와 브라우저 안 봇이 같은 함수를 쓴다.
 */
export function replyTo(
  text: string,
  locale: ConsultLocale,
  catalog: readonly BotCatalogItem[],
): BotReply {
  const intent = detectIntent(text);
  const suggestions = SUGGESTIONS[locale];

  // 추천·이벤트는 상품을 골라 함께 보낸다. 이벤트는 할인율이 가장 큰 3개.
  if (intent === "recommend" || intent === "event") {
    const category = detectCategory(text);
    const occasion = detectOccasion(text);
    const picks =
      intent === "event"
        ? // sort는 원본 배열을 바꾸므로 `[...catalog]`로 복사한 뒤 정렬한다(받은 배열은 readonly다).
          [...catalog].sort((a, b) => b.discountRate - a.discountRate).slice(0, 3)
        : pickProducts(catalog, { category, occasion });
    return {
      intent,
      text: intent === "event" ? TEXT.event[locale] : RECOMMEND_TEXT[locale],
      suggestions,
      products: picks.map((item) => toCard(item, locale)),
    };
  }

  // 그 밖의 의도는 정해 둔 답만 보낸다.
  return { intent, text: TEXT[intent][locale], suggestions, products: [] };
}

/**
 * 그 언어의 "자주 묻는 질문" 목록(대화가 비어 있을 때 화면이 쓴다)
 */
export function suggestionsFor(locale: ConsultLocale): string[] {
  return SUGGESTIONS[locale];
}
